import express from 'express';
import { ingestTrackingEvent, serveTrackerScript } from '../controllers/trackingController.js';

const router = express.Router();

router.get('/script/:trackingId', serveTrackerScript);
router.post('/', ingestTrackingEvent);

export default router;
