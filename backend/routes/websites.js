import express from 'express';
import {
  createWebsite,
  deleteWebsite,
  getWebsites,
  updateWebsite
} from '../controllers/websiteController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.route('/').get(getWebsites).post(createWebsite);
router.route('/:id').patch(updateWebsite).delete(deleteWebsite);

export default router;
