import express from 'express';
import {
  createRevenue,
  getRevenue,
  getRevenueById,
  updateRevenue,
  deleteRevenue,
  getRevenueSummary
} from '../controllers/revenueController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/summary', getRevenueSummary);
router.route('/').get(getRevenue).post(createRevenue);
router.route('/:id').get(getRevenueById).put(updateRevenue).delete(deleteRevenue);

export default router;
