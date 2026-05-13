import apiClient from './api.js';

export const updateProfileRequest = (payload) => apiClient.patch('/auth/me', payload);
export const updateWorkspaceRequest = (payload) => apiClient.patch('/auth/workspace', payload);
