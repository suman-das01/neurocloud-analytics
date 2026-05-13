import Analytics from '../models/Analytics.js';
import Revenue from '../models/Revenue.js';
import { asyncHandler } from '../utils/helpers.js';
import { generateAnalyticsInsights } from '../services/geminiService.js';
import { summarizeRecordsForGemini } from '../services/analyticsService.js';
import { buildTrackingWorkspaceSnapshot } from '../services/trackingService.js';

export const getAIInsights = asyncHandler(async (req, res) => {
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
