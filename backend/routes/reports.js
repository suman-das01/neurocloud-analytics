import express from 'express';
import {
  createReport,
  deleteReport,
  getReportById,
  getReports
} from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.route('/').get(getReports).post(createReport);
router.route('/:id').get(getReportById).delete(deleteReport);

export default router;
