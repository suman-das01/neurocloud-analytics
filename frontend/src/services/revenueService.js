import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchRevenue = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('revenue:list', params),
    () => apiClient.get('/revenue', { params }),
    8000,
    options
  );

export const fetchRevenueSummary = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('revenue:summary'),
    () => apiClient.get('/revenue/summary'),
    8000,
    options
  );
