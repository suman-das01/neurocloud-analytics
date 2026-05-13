import express from 'express';
import {
  deleteAssistantHistory,
  getAssistantHistory,
  postAssistantChat,
  streamAssistantChat
} from '../controllers/assistantController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.route('/history').get(getAssistantHistory).delete(deleteAssistantHistory);
router.post('/chat', postAssistantChat);
router.post('/chat/stream', streamAssistantChat);

export default router;
