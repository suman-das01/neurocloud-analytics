import AssistantMessage from '../models/AssistantMessage.js';
import { getOrSetCache, invalidateCacheByPrefix } from './cacheService.js';
import { buildAssistantWorkspaceSummary } from './analyticsSummaryService.js';

const MAX_HISTORY_MESSAGES = 40;
const MAX_CONTEXT_HISTORY_MESSAGES = 10;

const normalizeMessage = (message) => ({
  _id: message._id,
  role: message.role,
  content: message.content,
  metadata: message.metadata || {},
  createdAt: message.createdAt,
  updatedAt: message.updatedAt
});

export const getAssistantHistoryLimit = (value) => {
  const parsed = Number.parseInt(value, 10) || MAX_HISTORY_MESSAGES;
  return Math.min(100, Math.max(10, parsed));
};

export const loadAssistantHistory = async (ownerId, limit = MAX_HISTORY_MESSAGES) => {
  const normalizedLimit = getAssistantHistoryLimit(limit);
  const cacheKey = `assistant:${ownerId}:history:${normalizedLimit}`;

  return getOrSetCache(cacheKey, 5000, async () => {
    const rows = await AssistantMessage.find({ owner: ownerId })
      .sort({ createdAt: -1 })
      .limit(normalizedLimit)
      .lean();

    return rows.reverse().map(normalizeMessage);
  });
};

export const loadAssistantContextHistory = async (ownerId) => {
  const rows = await AssistantMessage.find({ owner: ownerId })
    .sort({ createdAt: -1 })
    .limit(MAX_CONTEXT_HISTORY_MESSAGES)
    .lean();

  return rows.reverse().map(normalizeMessage);
};

export const invalidateAssistantCache = (ownerId) => {
  invalidateCacheByPrefix(`assistant:${ownerId}:`);
};

export const loadAssistantWorkspaceSummary = buildAssistantWorkspaceSummary;

export const clearAssistantHistory = async (ownerId) => {
  await AssistantMessage.deleteMany({ owner: ownerId });
  invalidateAssistantCache(ownerId);
};
