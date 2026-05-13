import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchReports = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('reports:list', params),
    () => apiClient.get('/reports', { params }),
    8000,
    options
  );

export const createReportRequest = (payload) => apiClient.post('/reports', payload);
export const deleteReportRequest = (reportId) => apiClient.delete(`/reports/${reportId}`);
