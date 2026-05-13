import express from 'express';
import {
  createAnalytics,
  getAnalytics,
  getAnalyticsById,
  updateAnalytics,
  deleteAnalytics,
  getAnalyticsOverview,
  getAnalyticsTrends,
  getGeminiInsights
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/overview', getAnalyticsOverview);
router.get('/trends', getAnalyticsTrends);
router.get('/insights', getGeminiInsights);
router.route('/').get(getAnalytics).post(createAnalytics);
router.route('/:id').get(getAnalyticsById).put(updateAnalytics).delete(deleteAnalytics);

export default router;
