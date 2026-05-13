import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchDashboardSnapshot = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('dashboard:snapshot'),
    () => apiClient.get('/dashboard'),
    5000,
    options
  );

export const fetchDashboardActivity = (options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('dashboard:activity'),
    () => apiClient.get('/dashboard/activity'),
    5000,
    options
  );

export const createDashboardEntry = (payload) => apiClient.post('/dashboard/entry', payload);
