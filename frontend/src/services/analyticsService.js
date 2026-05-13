import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchAnalytics = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('analytics:list', params),
    () => apiClient.get('/analytics', { params }),
    8000,
    options
  );

export const fetchAnalyticsOverview = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('analytics:overview'),
    () => apiClient.get('/analytics/overview'),
    8000,
    options
  );

export const fetchAnalyticsTrends = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('analytics:trends', params),
    () => apiClient.get('/analytics/trends', { params }),
    8000,
    options
  );

export const fetchAnalyticsInsights = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('analytics:insights'),
    () => apiClient.get('/analytics/insights'),
    10 * 60 * 1000,
    options
  );
