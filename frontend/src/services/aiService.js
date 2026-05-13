import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchAIInsights = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('ai:insights'),
    () => apiClient.get('/ai/insights'),
    10 * 60 * 1000,
    options
  );
