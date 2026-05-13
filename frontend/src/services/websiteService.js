import apiClient from './api.js';
import { buildRequestCacheKey, fetchWithCache } from './requestCache.js';

export const fetchWebsites = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('websites:list', params),
    () => apiClient.get('/websites', { params }),
    8000,
    options
  );

export const createWebsiteRequest = (payload) => apiClient.post('/websites', payload);
export const updateWebsiteRequest = (websiteId, payload) =>
  apiClient.patch(`/websites/${websiteId}`, payload);
export const deleteWebsiteRequest = (websiteId) => apiClient.delete(`/websites/${websiteId}`);
