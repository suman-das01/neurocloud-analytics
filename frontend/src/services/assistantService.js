import apiClient from './api.js';
import {
  buildRequestCacheKey,
  fetchWithCache,
  invalidateRequestCache
} from './requestCache.js';
import { TOKEN_KEY } from '../utils/constants.js';

const buildAssistantStreamUrl = () =>
  `${String(apiClient.defaults.baseURL || '').replace(/\/$/, '')}/assistant/chat/stream`;

const dispatchUnauthorized = () => {
  window.dispatchEvent(new CustomEvent('auth:unauthorized'));
};

const parseErrorResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    const payload = await response.json();
    return payload?.message || 'Unable to reach the analytics copilot.';
  }

  const text = await response.text();
  return text || 'Unable to reach the analytics copilot.';
};

const consumeNdjsonStream = async (response, onEvent) => {
  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error('Streaming is not supported by this browser.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      buffer += decoder.decode();
    } else {
      buffer += decoder.decode(value, { stream: true });
    }

    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }

      const event = JSON.parse(line);

      if (event.type === 'error') {
        throw new Error(event.message || 'Unable to complete the assistant response right now.');
      }

      onEvent?.(event);
    }

    if (done) {
      break;
    }
  }

  if (buffer.trim()) {
    const finalEvent = JSON.parse(buffer);

    if (finalEvent.type === 'error') {
      throw new Error(finalEvent.message || 'Unable to complete the assistant response right now.');
    }

    onEvent?.(finalEvent);
  }
};

export const fetchAssistantHistory = (params = {}, options = {}) =>
  fetchWithCache(
    buildRequestCacheKey('assistant:history', params),
    () => apiClient.get('/assistant/history', { params }),
    5000,
    options
  );

export const clearAssistantHistoryRequest = async () => {
  invalidateRequestCache('assistant:');
  const response = await apiClient.delete('/assistant/history');
  invalidateRequestCache('assistant:');
  return response;
};

export const sendAssistantMessage = async (payload) => {
  invalidateRequestCache('assistant:');
  const response = await apiClient.post('/assistant/chat', payload);
  invalidateRequestCache('assistant:');
  return response;
};

export const streamAssistantMessage = async (payload, { onEvent } = {}) => {
  invalidateRequestCache('assistant:');

  const token = localStorage.getItem(TOKEN_KEY);
  const response = await fetch(buildAssistantStreamUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-neurocloud-stream': '1',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(payload)
  });

  if (response.status === 401) {
    dispatchUnauthorized();
  }

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  await consumeNdjsonStream(response, onEvent);
  invalidateRequestCache('assistant:');
};
