import { AppError } from '../middleware/errorHandler.js';

export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export const slugify = (value = '') =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'workspace';

export const normalizeDomain = (value = '') => {
  const trimmed = value.trim().toLowerCase();

  if (!trimmed) {
    return '';
  }

  const withProtocol = /^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed;

  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new AppError('Invalid domain or URL provided.', 400);
  }

  return parsed.hostname.replace(/^www\./, '');
};

export const matchesDomain = (hostname = '', domain = '') => {
  const normalizedHost = normalizeDomain(hostname);
  const normalizedDomain = normalizeDomain(domain);

  if (!normalizedDomain) {
    return true;
  }

  return (
    normalizedHost === normalizedDomain ||
    normalizedHost.endsWith(`.${normalizedDomain}`)
  );
};

export const calculatePercentageChange = (currentValue, previousValue) => {
  if (!previousValue) {
    return currentValue > 0 ? 100 : 0;
  }

  return Number((((currentValue - previousValue) / previousValue) * 100).toFixed(2));
};

export const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const parsePagination = (query, defaultLimit = 24, maxLimit = 100) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const requestedLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, requestedLimit));
  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    skip
  };
};

export const formatChartLabel = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });

export const normalizeDateRange = (startValue, endValue, fallbackValue = new Date()) => {
  const startDate = startValue ? new Date(startValue) : new Date(fallbackValue);
  const endDate = endValue ? new Date(endValue) : new Date(startDate);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new AppError('Invalid date range provided.', 400);
  }

  return {
    startDate,
    endDate
  };
};
