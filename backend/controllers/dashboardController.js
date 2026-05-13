import Analytics from '../models/Analytics.js';
import Revenue from '../models/Revenue.js';
import Report from '../models/Report.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  buildAnalyticsOverview,
  buildDashboardSnapshot,
  emitDashboardUpdate,
  normalizeRevenueSource,
  summarizeRecordsForGemini
} from '../services/analyticsService.js';
import { getOrSetCache } from '../services/cacheService.js';
import { generateAnalyticsInsights } from '../services/geminiService.js';
import { buildTrackingWorkspaceSnapshot } from '../services/trackingService.js';
import { asyncHandler, normalizeDateRange } from '../utils/helpers.js';

export const getDashboardSnapshot = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user._id}:snapshot`;

  const snapshot = await getOrSetCache(cacheKey, 8000, async () => {
    const [analyticsRecords, revenueRecords, reports, trackingSnapshot] = await Promise.all([
      Analytics.find({ owner: req.user._id }).sort({ recordedAt: -1 }).lean(),
      Revenue.find({ owner: req.user._id }).sort({ periodStart: -1 }).lean(),
      Report.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
      buildTrackingWorkspaceSnapshot(req.user._id)
    ]);

    const overview = {
      ...buildAnalyticsOverview(analyticsRecords, revenueRecords),
      ...trackingSnapshot.overview
    };
    const dashboardSnapshot = buildDashboardSnapshot(
      analyticsRecords,
      revenueRecords,
      reports,
      trackingSnapshot
    );

    return {
      workspace: req.user.workspace,
      overview,
      ...dashboardSnapshot
    };
  });

  res.status(200).json({
    success: true,
    data: snapshot
  });
});

export const createDashboardEntry = asyncHandler(async (req, res) => {
  const {
    visitors = 0,
    revenue = 0,
    conversions = 0,
    activeUsers = 0,
    trafficSource,
    campaignName,
    growthPercentage = 0,
    dateRangeStart,
    dateRangeEnd
  } = req.body;

  if (!trafficSource || !campaignName || !dateRangeStart) {
    throw new AppError('Traffic source, campaign name, and date range start are required.', 400);
  }

  const { startDate, endDate } = normalizeDateRange(dateRangeStart, dateRangeEnd, dateRangeStart);
  const numericRevenue = Number(revenue || 0);

  const analyticsRecord = await Analytics.create({
    owner: req.user._id,
    workspaceName: req.user.workspace?.name || '',
    name: campaignName,
    source: trafficSource,
    trafficSource,
    campaignName,
    category: 'traffic',
    visitors: Number(visitors || 0),
    revenue: numericRevenue,
    conversions: Number(conversions || 0),
    activeUsers: Number(activeUsers || 0),
    growthPercentage: Number(growthPercentage || 0),
    bounceRate: 0,
    avgSessionDuration: 0,
    cost: 0,
    status: Number(growthPercentage || 0) >= 0 ? 'healthy' : 'warning',
    dateRangeStart: startDate,
    dateRangeEnd: endDate,
    recordedAt: endDate
  });

  let revenueRecord = null;

  if (numericRevenue > 0) {
    revenueRecord = await Revenue.create({
      owner: req.user._id,
      workspaceName: req.user.workspace?.name || '',
      title: `${campaignName} Revenue`,
      campaignName,
      source: normalizeRevenueSource(trafficSource),
      amount: numericRevenue,
      expenses: 0,
      currency: req.user.workspace?.currency || 'USD',
      growthRate: Number(growthPercentage || 0),
      notes: `Generated from analytics entry for ${campaignName}.`,
      periodStart: startDate,
      periodEnd: endDate
    });
  }

  emitDashboardUpdate(req, 'dashboard:entry-created', {
    analytics: analyticsRecord,
    revenue: revenueRecord
  });

  res.status(201).json({
    success: true,
    message: 'Analytics workspace entry created successfully.',
    data: {
      analytics: analyticsRecord,
      revenue: revenueRecord
    }
  });
});

export const getDashboardActivity = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user._id}:activity`;

  const activity = await getOrSetCache(cacheKey, 8000, async () => {
    const [analyticsRecords, revenueRecords, reports, trackingSnapshot] = await Promise.all([
      Analytics.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(6).lean(),
      Revenue.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(6).lean(),
      Report.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(6).lean(),
      buildTrackingWorkspaceSnapshot(req.user._id)
    ]);

    return [
      ...analyticsRecords.map((record) => ({
        type: 'analytics',
        title: record.campaignName || record.name,
        subtitle: record.trafficSource || record.source,
        createdAt: record.createdAt
      })),
      ...revenueRecords.map((record) => ({
        type: 'revenue',
        title: record.title,
        subtitle: record.source,
        createdAt: record.createdAt
      })),
      ...reports.map((record) => ({
        type: 'report',
        title: record.title,
        subtitle: record.status,
        createdAt: record.createdAt
      })),
      ...(trackingSnapshot.recentEvents || []).map((record) => ({
        type: 'tracking',
        title: record.websiteName,
        subtitle: `${record.type} ${record.path || ''}`.trim(),
        createdAt: record.occurredAt
      }))
    ]
      .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
      .slice(0, 10);
  });

  res.status(200).json({
    success: true,
    data: activity
  });
});

export const getDashboardInsights = asyncHandler(async (req, res) => {
  const [analyticsRecords, revenueRecords, trackingSnapshot] = await Promise.all([
    Analytics.find({ owner: req.user._id }).sort({ recordedAt: -1 }).limit(30).lean(),
    Revenue.find({ owner: req.user._id }).sort({ periodStart: -1 }).limit(30).lean(),
    buildTrackingWorkspaceSnapshot(req.user._id)
  ]);

  const insights = await generateAnalyticsInsights(
    summarizeRecordsForGemini(analyticsRecords, revenueRecords, trackingSnapshot)
  );

  res.status(200).json({
    success: true,
    data: insights
  });
});
