import express from 'express';
import {
  createDashboardEntry,
  getDashboardActivity,
  getDashboardInsights,
  getDashboardSnapshot
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', getDashboardSnapshot);
router.get('/activity', getDashboardActivity);
router.get('/insights', getDashboardInsights);
router.post('/entry', createDashboardEntry);

export default router;
