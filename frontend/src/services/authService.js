import apiClient from './api.js';

export const loginUser = (payload) => apiClient.post('/auth/login', payload);
export const registerUser = (payload) => apiClient.post('/auth/register', payload);
