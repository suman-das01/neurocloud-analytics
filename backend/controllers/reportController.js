import Analytics from '../models/Analytics.js';
import Report from '../models/Report.js';
import Revenue from '../models/Revenue.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitDashboardUpdate, summarizeRecordsForGemini } from '../services/analyticsService.js';
import { generateAnalyticsInsights } from '../services/geminiService.js';
import { asyncHandler, escapeRegex, normalizeDateRange, parsePagination } from '../utils/helpers.js';

const buildReportMetrics = (analyticsRecords, revenueRecords) => {
  const visitors = analyticsRecords.reduce((sum, item) => sum + Number(item.visitors || 0), 0);
  const revenue = revenueRecords.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const conversions = analyticsRecords.reduce(
    (sum, item) => sum + Number(item.conversions || 0),
    0
  );
  const activeUsers = analyticsRecords.reduce(
    (sum, item) => sum + Number(item.activeUsers || 0),
    0
  );
  const growthPercentage =
    analyticsRecords.length > 0
      ? Number(
          (
            analyticsRecords.reduce((sum, item) => sum + Number(item.growthPercentage || 0), 0) /
            analyticsRecords.length
          ).toFixed(2)
        )
      : 0;

  return {
    visitors,
    revenue,
    conversions,
    activeUsers,
    growthPercentage
  };
};

export const getReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 10, 100);
  const search = req.query.search?.trim();
  const filters = { owner: req.user._id };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filters.$or = [{ title: pattern }, { status: pattern }, { summary: pattern }];
  }

  const [reports, totalCount] = await Promise.all([
    Report.find(filters).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Report.countDocuments(filters)
  ]);

  res.status(200).json({
    success: true,
    count: reports.length,
    totalCount,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      hasNextPage: skip + reports.length < totalCount,
      hasPreviousPage: page > 1
    },
    data: reports
  });
});

export const getReportById = asyncHandler(async (req, res) => {
  const report = await Report.findOne({ _id: req.params.id, owner: req.user._id });

  if (!report) {
    throw new AppError('Report not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: report
  });
});

export const createReport = asyncHandler(async (req, res) => {
  const { title, periodStart, periodEnd } = req.body;

  if (!title || !periodStart) {
    throw new AppError('Report title and period start are required.', 400);
  }

  const { startDate, endDate } = normalizeDateRange(periodStart, periodEnd, periodStart);

  const [analyticsRecords, revenueRecords] = await Promise.all([
    Analytics.find({
      owner: req.user._id,
      recordedAt: { $gte: startDate, $lte: endDate }
    }).lean(),
    Revenue.find({
      owner: req.user._id,
      periodStart: { $lte: endDate },
      periodEnd: { $gte: startDate }
    }).lean()
  ]);

  const metrics = buildReportMetrics(analyticsRecords, revenueRecords);
  const insights = await generateAnalyticsInsights(
    summarizeRecordsForGemini(analyticsRecords, revenueRecords)
  );

  const report = await Report.create({
    owner: req.user._id,
    workspaceName: req.user.workspace?.name || '',
    title,
    status: 'generated',
    generatedBy: insights.generated ? 'ai' : 'system',
    periodStart: startDate,
    periodEnd: endDate,
    summary: insights.summary || insights.insight || 'Report generated successfully.',
    metrics,
    insights: {
      risks: insights.risks || [],
      opportunities: insights.opportunities || [],
      recommendations: insights.recommendations || []
    }
  });

  emitDashboardUpdate(req, 'report:created', {
    reportId: report._id,
    title: report.title
  });

  res.status(201).json({
    success: true,
    message: 'Report generated successfully.',
    data: report
  });
});

export const deleteReport = asyncHandler(async (req, res) => {
  const report = await Report.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!report) {
    throw new AppError('Report not found.', 404);
  }

  emitDashboardUpdate(req, 'report:deleted', {
    reportId: report._id,
    title: report.title
  });

  res.status(200).json({
    success: true,
    message: 'Report deleted successfully.'
  });
});
