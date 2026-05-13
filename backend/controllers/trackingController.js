import Website from '../models/Website.js';
import { AppError } from '../middleware/errorHandler.js';
import { buildTrackerScript, recordTrackingPayload } from '../services/trackingService.js';
import { asyncHandler } from '../utils/helpers.js';

export const serveTrackerScript = asyncHandler(async (req, res) => {
  const website = await Website.findOne({
    trackingId: req.params.trackingId,
    isActive: true
  }).lean();

  if (!website) {
    throw new AppError('Tracking script not found for this website.', 404);
  }

  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
  res.status(200).send(buildTrackerScript({ trackingId: website.trackingId }));
});

export const ingestTrackingEvent = asyncHandler(async (req, res) => {
  const { website, session } = await recordTrackingPayload(req, req.body);

  res.status(202).json({
    success: true,
    data: {
      websiteId: website._id,
      trackingId: website.trackingId,
      sessionId: session.sessionId
    }
  });
});
