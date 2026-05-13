import AssistantMessage from '../models/AssistantMessage.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  clearAssistantHistory,
  getAssistantHistoryLimit,
  invalidateAssistantCache,
  loadAssistantContextHistory,
  loadAssistantHistory,
  loadAssistantWorkspaceSummary
} from '../services/assistantService.js';
import {
  generateAnalyticsCopilotReply,
  streamAnalyticsCopilotReply
} from '../services/geminiService.js';
import { asyncHandler } from '../utils/helpers.js';

const serializeMessage = (message) => ({
  _id: message._id,
  role: message.role,
  content: message.content,
  metadata: message.metadata || {},
  createdAt: message.createdAt,
  updatedAt: message.updatedAt
});

const validateMessageInput = (rawMessage) => {
  const message = rawMessage?.trim();

  if (!message) {
    throw new AppError('A message is required to chat with the assistant.', 400);
  }

  if (message.length > 4000) {
    throw new AppError('Assistant messages must be 4000 characters or fewer.', 400);
  }

  return message;
};

const buildAssistantMetadata = (reply, promptLabel) => ({
  model: reply.model || '',
  generated: Boolean(reply.generated),
  promptLabel
});

const writeStreamEvent = (res, payload) => {
  res.write(`${JSON.stringify(payload)}\n`);
};

export const getAssistantHistory = asyncHandler(async (req, res) => {
  const limit = getAssistantHistoryLimit(req.query.limit);
  const history = await loadAssistantHistory(req.user._id, limit);

  res.status(200).json({
    success: true,
    count: history.length,
    data: history
  });
});

export const deleteAssistantHistory = asyncHandler(async (req, res) => {
  await clearAssistantHistory(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Assistant history cleared successfully.'
  });
});

export const postAssistantChat = asyncHandler(async (req, res) => {
  const message = validateMessageInput(req.body.message);
  const promptLabel = req.body.promptLabel?.trim() || '';

  const [history, summary] = await Promise.all([
    loadAssistantContextHistory(req.user._id),
    loadAssistantWorkspaceSummary(req.user)
  ]);

  const assistantReply = await generateAnalyticsCopilotReply({
    workspaceName: summary.workspace?.name,
    question: message,
    history,
    summary
  });

  const [userMessage, assistantMessage] = await AssistantMessage.insertMany([
    {
      owner: req.user._id,
      role: 'user',
      content: message,
      metadata: {
        promptLabel
      }
    },
    {
      owner: req.user._id,
      role: 'assistant',
      content: assistantReply.message,
      metadata: buildAssistantMetadata(assistantReply, promptLabel)
    }
  ]);

  invalidateAssistantCache(req.user._id);

  res.status(201).json({
    success: true,
    data: {
      userMessage: serializeMessage(userMessage),
      assistantMessage: serializeMessage(assistantMessage),
      mode: assistantReply.mode || (assistantReply.generated ? 'live' : 'fallback'),
      followUps: assistantReply.followUps || []
    }
  });
});

export const streamAssistantChat = async (req, res, next) => {
  let streamOpened = false;

  try {
    const message = validateMessageInput(req.body.message);
    const promptLabel = req.body.promptLabel?.trim() || '';

    const [history, summary] = await Promise.all([
      loadAssistantContextHistory(req.user._id),
      loadAssistantWorkspaceSummary(req.user)
    ]);

    const userMessage = await AssistantMessage.create({
      owner: req.user._id,
      role: 'user',
      content: message,
      metadata: {
        promptLabel
      }
    });

    invalidateAssistantCache(req.user._id);

    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    streamOpened = true;
    writeStreamEvent(res, {
      type: 'ack',
      userMessage: serializeMessage(userMessage)
    });

    const assistantReply = await streamAnalyticsCopilotReply({
      workspaceName: summary.workspace?.name,
      question: message,
      history,
      summary,
      onChunk: (delta) => {
        if (!res.writableEnded) {
          writeStreamEvent(res, {
            type: 'chunk',
            delta
          });
        }
      }
    });

    const assistantMessage = await AssistantMessage.create({
      owner: req.user._id,
      role: 'assistant',
      content: assistantReply.message,
      metadata: buildAssistantMetadata(assistantReply, promptLabel)
    });

    invalidateAssistantCache(req.user._id);

    if (!res.writableEnded) {
      writeStreamEvent(res, {
        type: 'done',
        mode: assistantReply.mode || (assistantReply.generated ? 'live' : 'fallback'),
        followUps: assistantReply.followUps || [],
        assistantMessage: serializeMessage(assistantMessage)
      });
      res.end();
    }
  } catch (error) {
    if (!streamOpened || res.writableEnded) {
      return next(error);
    }

    writeStreamEvent(res, {
      type: 'error',
      message: error.message || 'Unable to complete the assistant response right now.'
    });
    res.end();
  }
};
