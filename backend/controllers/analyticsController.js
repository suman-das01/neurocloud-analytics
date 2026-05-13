import Analytics from '../models/Analytics.js';
import Revenue from '../models/Revenue.js';
import { asyncHandler, escapeRegex, parsePagination } from '../utils/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  buildAnalyticsOverview,
  buildTimeSeries,
  emitDashboardUpdate,
  summarizeRecordsForGemini
} from '../services/analyticsService.js';
import { getOrSetCache } from '../services/cacheService.js';
import { generateAnalyticsInsights } from '../services/geminiService.js';
import { buildTrackingWorkspaceSnapshot } from '../services/trackingService.js';

export const createAnalytics = asyncHandler(async (req, res) => {
  const analytics = await Analytics.create({
    category: req.body.category || 'traffic',
    workspaceName: req.user.workspace?.name || '',
    trafficSource: req.body.trafficSource || req.body.source || '',
    campaignName: req.body.campaignName || req.body.name || '',
    growthPercentage: Number(req.body.growthPercentage || 0),
    revenue: Number(req.body.revenue || 0),
    dateRangeStart: req.body.dateRangeStart || req.body.recordedAt,
    dateRangeEnd: req.body.dateRangeEnd || req.body.recordedAt,
    ...req.body,
    owner: req.user._id
  });

  emitDashboardUpdate(req, 'analytics:created', analytics);

  res.status(201).json({
    success: true,
    message: 'Analytics record created successfully.',
    data: analytics
  });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12, 100);
  const search = req.query.search?.trim();
  const filters = { owner: req.user._id };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filters.$or = [
      { name: pattern },
      { campaignName: pattern },
      { source: pattern },
      { trafficSource: pattern },
      { category: pattern }
    ];
  }

  const [analytics, totalCount] = await Promise.all([
    Analytics.find(filters).sort({ recordedAt: -1 }).skip(skip).limit(limit).lean(),
    Analytics.countDocuments(filters)
  ]);

  res.status(200).json({
    success: true,
    count: analytics.length,
    totalCount,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      hasNextPage: skip + analytics.length < totalCount,
      hasPreviousPage: page > 1
    },
    data: analytics
  });
});

export const getAnalyticsById = asyncHandler(async (req, res) => {
  const analytics = await Analytics.findOne({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!analytics) {
    throw new AppError('Analytics record not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: analytics
  });
});

export const updateAnalytics = asyncHandler(async (req, res) => {
  const analytics = await Analytics.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!analytics) {
    throw new AppError('Analytics record not found.', 404);
  }

  emitDashboardUpdate(req, 'analytics:updated', analytics);

  res.status(200).json({
    success: true,
    message: 'Analytics record updated successfully.',
    data: analytics
  });
});

export const deleteAnalytics = asyncHandler(async (req, res) => {
  const analytics = await Analytics.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!analytics) {
    throw new AppError('Analytics record not found.', 404);
  }

  emitDashboardUpdate(req, 'analytics:deleted', { id: analytics._id });

  res.status(200).json({
    success: true,
    message: 'Analytics record deleted successfully.'
  });
});

export const getAnalyticsOverview = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user._id}:analytics-overview`;
  const overview = await getOrSetCache(cacheKey, 8000, async () => {
    const [analytics, revenue] = await Promise.all([
      Analytics.find({ owner: req.user._id }).lean(),
      Revenue.find({ owner: req.user._id }).lean()
    ]);

    return buildAnalyticsOverview(analytics, revenue);
  });

  res.status(200).json({
    success: true,
    data: overview
  });
});

export const getAnalyticsTrends = asyncHandler(async (req, res) => {
  const { metric = 'visitors', range = '30d' } = req.query;
  const cacheKey = `dashboard:${req.user._id}:analytics-trends:${metric}:${range}`;

  const trends = await getOrSetCache(cacheKey, 8000, async () => {
    const analytics = await Analytics.find({ owner: req.user._id })
      .sort({ recordedAt: 1 })
      .lean();

    return buildTimeSeries(analytics, metric, range);
  });

  res.status(200).json({
    success: true,
    metric,
    range,
    data: trends
  });
});

export const getGeminiInsights = asyncHandler(async (req, res) => {
  const [analytics, revenue, trackingSnapshot] = await Promise.all([
    Analytics.find({ owner: req.user._id }).sort({ recordedAt: -1 }).limit(20).lean(),
    Revenue.find({ owner: req.user._id }).sort({ periodStart: -1 }).limit(20).lean(),
    buildTrackingWorkspaceSnapshot(req.user._id)
  ]);

  const dataset = summarizeRecordsForGemini(analytics, revenue, trackingSnapshot);
  const insights = await generateAnalyticsInsights(dataset);

  res.status(200).json({
    success: true,
    data: insights
  });
});
