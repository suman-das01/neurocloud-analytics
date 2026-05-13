const cacheStore = new Map();
const pendingStore = new Map();

const isExpired = (entry) => !entry || entry.expiresAt <= Date.now();

export const getCache = (key) => {
  const entry = cacheStore.get(key);

  if (isExpired(entry)) {
    cacheStore.delete(key);
    return null;
  }

  return entry.value;
};

export const setCache = (key, value, ttlMs) => {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });

  return value;
};

export const getOrSetCache = async (key, ttlMs, loader) => {
  const cachedValue = getCache(key);
  if (cachedValue !== null) {
    return cachedValue;
  }

  if (pendingStore.has(key)) {
    return pendingStore.get(key);
  }

  const pendingPromise = Promise.resolve()
    .then(loader)
    .then((value) => {
      pendingStore.delete(key);
      return setCache(key, value, ttlMs);
    })
    .catch((error) => {
      pendingStore.delete(key);
      throw error;
    });

  pendingStore.set(key, pendingPromise);
  return pendingPromise;
};

export const invalidateCacheByPrefix = (prefix) => {
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }

  for (const key of pendingStore.keys()) {
    if (key.startsWith(prefix)) {
      pendingStore.delete(key);
    }
  }
};
