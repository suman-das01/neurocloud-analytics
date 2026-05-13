const responseCache = new Map();
const pendingRequests = new Map();

const isExpired = (entry) => !entry || entry.expiresAt <= Date.now();

export const buildRequestCacheKey = (scope, params = {}) =>
  `${scope}:${JSON.stringify(params || {})}`;

export const getCachedResponse = (key) => {
  const entry = responseCache.get(key);

  if (isExpired(entry)) {
    responseCache.delete(key);
    return null;
  }

  return entry.value;
};

export const invalidateRequestCache = (prefix = '') => {
  for (const key of responseCache.keys()) {
    if (!prefix || key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }

  for (const key of pendingRequests.keys()) {
    if (!prefix || key.startsWith(prefix)) {
      pendingRequests.delete(key);
    }
  }
};

export const fetchWithCache = async (key, requestFn, ttlMs = 8000, options = {}) => {
  const { force = false } = options;

  if (!force) {
    const cachedValue = getCachedResponse(key);
    if (cachedValue !== null) {
      return cachedValue;
    }

    if (pendingRequests.has(key)) {
      return pendingRequests.get(key);
    }
  }

  const pendingPromise = Promise.resolve()
    .then(requestFn)
    .then((response) => {
      pendingRequests.delete(key);
      responseCache.set(key, {
        value: response,
        expiresAt: Date.now() + ttlMs
      });
      return response;
    })
    .catch((error) => {
      pendingRequests.delete(key);
      throw error;
    });

  pendingRequests.set(key, pendingPromise);
  return pendingPromise;
};
