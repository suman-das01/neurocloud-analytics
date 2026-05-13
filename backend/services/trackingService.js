import { randomBytes } from 'crypto';
import geoip from 'geoip-lite';
import { UAParser } from 'ua-parser-js';
import TrackingEvent from '../models/TrackingEvent.js';
import TrackingSession from '../models/TrackingSession.js';
import Website from '../models/Website.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitDashboardUpdateByUser } from './analyticsService.js';
import { getOrSetCache } from './cacheService.js';
import { matchesDomain, normalizeDomain } from '../utils/helpers.js';

const ACTIVE_VISITOR_WINDOW_MS = 5 * 60 * 1000;
const TREND_WINDOW_DAYS = 30;
const REALTIME_WINDOW_MS = 60 * 60 * 1000;

const safeNumber = (value) => {
  const nextValue = Number(value || 0);
  return Number.isFinite(nextValue) && nextValue >= 0 ? nextValue : 0;
};

const buildDateLabel = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });

const getBaseUrl = (req) => `${req.protocol}://${req.get('host')}`;

const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  const rawIp = firstForwarded || req.ip || req.socket?.remoteAddress || '';

  return rawIp.replace('::ffff:', '').replace('::1', '127.0.0.1');
};

const getCountryFromRequest = (req) => {
  const lookup = geoip.lookup(getClientIp(req));
  return lookup?.country || 'Unknown';
};

const getSourceFromPayload = ({ referrer = '', pageUrl = '' }) => {
  try {
    if (pageUrl) {
      const url = new URL(pageUrl);
      const utmSource = url.searchParams.get('utm_source');

      if (utmSource) {
        return utmSource.toLowerCase();
      }
    }
  } catch {}

  if (!referrer) {
    return 'direct';
  }

  try {
    return normalizeDomain(referrer) || 'direct';
  } catch {
    return 'direct';
  }
};

const getClientMetadata = (req, payload) => {
  const parser = new UAParser(payload.userAgent || req.get('user-agent') || '');
  const device = parser.getDevice();
  const browser = parser.getBrowser();

  let deviceType = device.type || 'desktop';
  if (!device.type) {
    const screenWidth = Number(payload.screenWidth || 0);

    if (screenWidth && screenWidth < 768) {
      deviceType = 'mobile';
    } else if (screenWidth && screenWidth < 1024) {
      deviceType = 'tablet';
    }
  }

  return {
    deviceType,
    browser: browser.name || 'Unknown',
    country: getCountryFromRequest(req),
    source: getSourceFromPayload(payload)
  };
};

const shouldPersistEvent = (eventType) => ['pageview', 'click', 'session_end'].includes(eventType);

const buildSessionDuration = (session, payloadDuration, occurredAt) => {
  const elapsedSeconds = Math.max(
    0,
    Math.round((occurredAt.getTime() - new Date(session.startedAt).getTime()) / 1000)
  );

  return Math.max(safeNumber(payloadDuration), safeNumber(session.durationSeconds), elapsedSeconds);
};

const buildSessionStatus = (session) => {
  const engaged = session.pageViews > 1 || session.clicks > 0 || session.durationSeconds >= 30;

  return {
    engaged,
    bounced: !engaged && session.pageViews <= 1
  };
};

const buildFiveMinuteBuckets = (events) => {
  const buckets = events.reduce((accumulator, event) => {
    const occurredAt = new Date(event.occurredAt);
    const bucketDate = new Date(occurredAt);
    bucketDate.setSeconds(0, 0);
    bucketDate.setMinutes(Math.floor(bucketDate.getMinutes() / 5) * 5);

    const key = bucketDate.toISOString();
    accumulator[key] = (accumulator[key] || 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(buckets)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({
      date,
      label: new Date(date).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      }),
      value
    }));
};

export const createTrackingId = () => `trk_${randomBytes(10).toString('hex')}`;

export const buildTrackerUrl = (req, trackingId) =>
  `${getBaseUrl(req)}/api/track/script/${trackingId}`;

export const buildTrackerEmbedSnippet = (req, trackingId) =>
  `<script async src="${buildTrackerUrl(req, trackingId)}"></script>`;

export const buildTrackerScript = ({ trackingId }) => `(() => {
  const trackingId = ${JSON.stringify(trackingId)};
  if (!trackingId) return;

  const scriptSrc = document.currentScript && document.currentScript.src;
  if (!scriptSrc) return;

  const trackerUrl = new URL(scriptSrc);
  const endpoint = trackerUrl.origin + '/api/track';
  const visitorKey = 'nc_visitor_' + trackingId;
  const sessionKey = 'nc_session_' + trackingId;
  const safeUUID = () => {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return 'nc_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  };

  const readOrCreate = (storage, key) => {
    try {
      const existing = storage.getItem(key);
      if (existing) return existing;
      const nextValue = safeUUID();
      storage.setItem(key, nextValue);
      return nextValue;
    } catch {
      return safeUUID();
    }
  };

  const visitorId = readOrCreate(window.localStorage, visitorKey);
  const sessionId = readOrCreate(window.sessionStorage, sessionKey);
  const sessionStartedAt = Date.now();
  let lastTrackedPath = window.location.pathname + window.location.search;
  let sessionClosed = false;

  const buildPayload = (eventType, extra = {}) => ({
    trackingId,
    eventType,
    visitorId,
    sessionId,
    pageUrl: window.location.href,
    path: extra.path || (window.location.pathname + window.location.search),
    title: extra.title || document.title,
    referrer: document.referrer || '',
    userAgent: navigator.userAgent || '',
    screenWidth: window.innerWidth || window.screen.width || 0,
    screenHeight: window.innerHeight || window.screen.height || 0,
    language: navigator.language || '',
    timezone:
      (window.Intl &&
        window.Intl.DateTimeFormat &&
        window.Intl.DateTimeFormat().resolvedOptions().timeZone) ||
      '',
    sessionDuration: Math.max(0, Math.round((Date.now() - sessionStartedAt) / 1000)),
    occurredAt: new Date().toISOString(),
    ...extra
  });

  const send = (eventType, extra = {}) => {
    const payload = buildPayload(eventType, extra);
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: eventType === 'session_end'
    }).catch(() => {});
  };

  const trackPageview = (navigationType = 'load') => {
    const currentPath = window.location.pathname + window.location.search;
    lastTrackedPath = currentPath;
    send('pageview', {
      path: currentPath,
      navigationType
    });
  };

  const clickHandler = (event) => {
    const rawTarget =
      event.target && event.target.closest
        ? event.target.closest('a, button, input[type="submit"], [role="button"], [data-track]')
        : event.target;

    const targetLabel = rawTarget
      ? [rawTarget.tagName || '', rawTarget.id ? '#' + rawTarget.id : '', (rawTarget.innerText || rawTarget.textContent || '').trim().slice(0, 80)]
          .filter(Boolean)
          .join(' ')
          .trim()
      : 'document';

    send('click', {
      clickTarget: targetLabel || 'document'
    });
  };

  const onHistoryChange = (label) => {
    window.setTimeout(() => {
      const nextPath = window.location.pathname + window.location.search;
      if (nextPath !== lastTrackedPath) {
        trackPageview(label);
      }
    }, 0);
  };

  const originalPushState = history.pushState;
  history.pushState = function pushState() {
    originalPushState.apply(history, arguments);
    onHistoryChange('pushState');
  };

  const originalReplaceState = history.replaceState;
  history.replaceState = function replaceState() {
    originalReplaceState.apply(history, arguments);
    onHistoryChange('replaceState');
  };

  window.addEventListener('popstate', () => onHistoryChange('popstate'));

  const heartbeatTimer = window.setInterval(() => {
    send('heartbeat');
  }, 15000);

  const closeSession = () => {
    if (sessionClosed) return;
    sessionClosed = true;
    window.clearInterval(heartbeatTimer);
    send('session_end');
  };

  window.addEventListener('pagehide', closeSession);
  window.addEventListener('beforeunload', closeSession);
  document.addEventListener('click', clickHandler, { passive: true });

  trackPageview('load');

  window.NeuroCloudTracker = {
    trackingId,
    visitorId,
    sessionId,
    trackPageview: (path, title) =>
      send('pageview', {
        path: path || window.location.pathname + window.location.search,
        title: title || document.title,
        pageUrl: path ? window.location.origin + path : window.location.href
      })
  };
})();`;

export const recordTrackingPayload = async (req, payload) => {
  const {
    trackingId,
    eventType = 'pageview',
    sessionId,
    visitorId,
    path = '/',
    title = '',
    referrer = '',
    pageUrl = '',
    clickTarget = '',
    occurredAt: occurredAtValue,
    sessionDuration = 0
  } = payload;

  if (!trackingId || !sessionId || !visitorId) {
    throw new AppError('trackingId, sessionId, and visitorId are required.', 400);
  }

  if (!['pageview', 'click', 'heartbeat', 'session_end'].includes(eventType)) {
    throw new AppError('Unsupported tracking event type.', 400);
  }

  const website = await Website.findOne({ trackingId, isActive: true });
  if (!website) {
    throw new AppError('Tracking ID not found or inactive.', 404);
  }

  const occurredAt = occurredAtValue ? new Date(occurredAtValue) : new Date();
  if (Number.isNaN(occurredAt.getTime())) {
    throw new AppError('Invalid occurredAt timestamp.', 400);
  }

  if (pageUrl) {
    const pageHostname = normalizeDomain(pageUrl);
    if (pageHostname && !matchesDomain(pageHostname, website.domain)) {
      throw new AppError('Tracked domain does not match the configured website.', 400);
    }
  }

  const metadata = getClientMetadata(req, payload);
  const source = metadata.source || 'direct';

  let session = await TrackingSession.findOne({
    website: website._id,
    sessionId
  });

  if (!session) {
    session = new TrackingSession({
      owner: website.owner,
      website: website._id,
      trackingId: website.trackingId,
      visitorId,
      sessionId,
      entryPath: path,
      exitPath: path,
      referrer,
      source,
      deviceType: metadata.deviceType,
      browser: metadata.browser,
      country: metadata.country,
      startedAt: occurredAt,
      lastActivityAt: occurredAt
    });
  }

  session.lastActivityAt = occurredAt;
  session.exitPath = path || session.exitPath;
  session.referrer = session.referrer || referrer;
  session.source = session.source || source;
  session.deviceType = session.deviceType || metadata.deviceType;
  session.browser = session.browser || metadata.browser;
  session.country = session.country || metadata.country;
  session.durationSeconds = buildSessionDuration(session, sessionDuration, occurredAt);

  if (eventType === 'pageview') {
    session.pageViews += 1;
    session.isActive = true;
  }

  if (eventType === 'click') {
    session.clicks += 1;
    session.isActive = true;
  }

  if (eventType === 'heartbeat') {
    session.isActive = true;
  }

  if (eventType === 'session_end') {
    session.isActive = false;
    session.endedAt = occurredAt;
  }

  const sessionStatus = buildSessionStatus(session);
  session.engaged = sessionStatus.engaged;
  session.bounced = eventType === 'session_end' ? sessionStatus.bounced : false;

  await session.save();

  let trackingEvent = null;
  if (shouldPersistEvent(eventType)) {
    trackingEvent = await TrackingEvent.create({
      owner: website.owner,
      website: website._id,
      trackingId: website.trackingId,
      visitorId,
      sessionId,
      type: eventType,
      pageUrl,
      path,
      title,
      referrer,
      source,
      deviceType: metadata.deviceType,
      browser: metadata.browser,
      country: metadata.country,
      durationSeconds: session.durationSeconds,
      clickTarget: String(clickTarget || '').slice(0, 180),
      metadata: {
        language: payload.language || '',
        timezone: payload.timezone || '',
        navigationType: payload.navigationType || ''
      },
      occurredAt
    });
  }

  website.lastSeenAt = occurredAt;
  website.lastEventAt = occurredAt;
  await website.save();

  if (eventType !== 'heartbeat') {
    emitDashboardUpdateByUser(req.app, website.owner, `tracking:${eventType}`, {
      websiteId: website._id,
      websiteName: website.name,
      path,
      sessionId,
      visitorId,
      source,
      country: metadata.country
    });
  }

  return {
    website,
    session,
    trackingEvent
  };
};

export const buildTrackingWorkspaceSnapshot = async (ownerId) => {
  const normalizedOwnerId = ownerId.toString();

  return getOrSetCache(`tracking:${normalizedOwnerId}:snapshot`, 10000, async () => {
  const now = new Date();
  const activeSince = new Date(now.getTime() - ACTIVE_VISITOR_WINDOW_MS);
  const trendSince = new Date(now.getTime() - TREND_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const realtimeSince = new Date(now.getTime() - REALTIME_WINDOW_MS);

  const [
    websites,
    sessionSummaryRows,
    uniqueVisitorRows,
    activeVisitorRows,
    pageViewCount,
    clickCount,
    pageViewTrendRows,
    topPages,
    topCountries,
    trafficSources,
    recentSessions,
    recentEvents,
    websiteSessionRows,
    websitePageViewRows,
    realtimeEvents
  ] = await Promise.all([
    Website.find({ owner: ownerId }).sort({ createdAt: -1 }).lean(),
    TrackingSession.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          averageSessionDuration: { $avg: '$durationSeconds' },
          bouncedSessions: { $sum: { $cond: ['$bounced', 1, 0] } }
        }
      }
    ]),
    TrackingSession.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$visitorId' } },
      { $count: 'total' }
    ]),
    TrackingSession.aggregate([
      {
        $match: {
          owner: ownerId,
          isActive: true,
          lastActivityAt: { $gte: activeSince }
        }
      },
      { $group: { _id: '$visitorId' } },
      { $count: 'total' }
    ]),
    TrackingEvent.countDocuments({ owner: ownerId, type: 'pageview' }),
    TrackingEvent.countDocuments({ owner: ownerId, type: 'click' }),
    TrackingEvent.aggregate([
      {
        $match: {
          owner: ownerId,
          type: 'pageview',
          occurredAt: { $gte: trendSince }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$occurredAt'
            }
          },
          value: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    TrackingEvent.aggregate([
      { $match: { owner: ownerId, type: 'pageview' } },
      {
        $group: {
          _id: '$path',
          pageViews: { $sum: 1 },
          visitorIds: { $addToSet: '$visitorId' }
        }
      },
      {
        $project: {
          _id: 0,
          path: '$_id',
          pageViews: 1,
          uniqueVisitors: { $size: '$visitorIds' }
        }
      },
      { $sort: { pageViews: -1 } },
      { $limit: 6 }
    ]),
    TrackingSession.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: { $ifNull: ['$country', 'Unknown'] },
          value: { $sum: 1 },
          visitorIds: { $addToSet: '$visitorId' }
        }
      },
      {
        $project: {
          _id: 0,
          name: '$_id',
          value: 1,
          uniqueVisitors: { $size: '$visitorIds' }
        }
      },
      { $sort: { value: -1 } },
      { $limit: 6 }
    ]),
    TrackingSession.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: { $ifNull: ['$source', 'direct'] },
          value: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          name: '$_id',
          value: 1
        }
      },
      { $sort: { value: -1 } },
      { $limit: 6 }
    ]),
    TrackingSession.find({ owner: ownerId }).sort({ lastActivityAt: -1 }).limit(8).lean(),
    TrackingEvent.find({
      owner: ownerId,
      type: { $in: ['pageview', 'click', 'session_end'] }
    })
      .sort({ occurredAt: -1 })
      .limit(10)
      .lean(),
    TrackingSession.aggregate([
      { $match: { owner: ownerId } },
      {
        $group: {
          _id: '$website',
          uniqueVisitorIds: { $addToSet: '$visitorId' },
          sessions: { $sum: 1 },
          activeVisitors: {
            $sum: {
              $cond: [{ $gte: ['$lastActivityAt', activeSince] }, 1, 0]
            }
          }
        }
      }
    ]),
    TrackingEvent.aggregate([
      { $match: { owner: ownerId, type: 'pageview' } },
      {
        $group: {
          _id: '$website',
          pageViews: { $sum: 1 }
        }
      }
    ]),
    TrackingEvent.find({
      owner: ownerId,
      occurredAt: { $gte: realtimeSince },
      type: { $in: ['pageview', 'click'] }
    })
      .sort({ occurredAt: 1 })
      .select('occurredAt')
      .lean()
  ]);

  const websiteMap = new Map(websites.map((website) => [website._id.toString(), website]));
  const websitePageViewMap = new Map(
    websitePageViewRows.map((row) => [row._id.toString(), Number(row.pageViews || 0)])
  );

  const websitePerformance = websiteSessionRows.map((row) => {
    const website = websiteMap.get(row._id.toString());

    return {
      websiteId: row._id,
      name: website?.name || 'Website',
      domain: website?.domain || '',
      trackingId: website?.trackingId || '',
      uniqueVisitors: row.uniqueVisitorIds?.length || 0,
      sessions: Number(row.sessions || 0),
      activeVisitors: Number(row.activeVisitors || 0),
      pageViews: websitePageViewMap.get(row._id.toString()) || 0,
      lastSeenAt: website?.lastSeenAt || null
    };
  });

  const overviewRow = sessionSummaryRows[0] || {
    totalSessions: 0,
    averageSessionDuration: 0,
    bouncedSessions: 0
  };

  const decoratedSessions = recentSessions.map((session) => ({
    ...session,
    websiteName: websiteMap.get(session.website.toString())?.name || 'Website'
  }));

  const decoratedEvents = recentEvents.map((event) => ({
    ...event,
    websiteName: websiteMap.get(event.website.toString())?.name || 'Website'
  }));

    return {
      overview: {
        totalPageViews: pageViewCount,
        uniqueVisitors: uniqueVisitorRows[0]?.total || 0,
        realtimeVisitors: activeVisitorRows[0]?.total || 0,
        averageSessionDuration: Number(overviewRow.averageSessionDuration || 0),
        totalClicks: clickCount,
        bounceRate:
          overviewRow.totalSessions > 0
            ? Number(((overviewRow.bouncedSessions / overviewRow.totalSessions) * 100).toFixed(2))
            : 0,
        totalSessions: Number(overviewRow.totalSessions || 0),
        totalWebsites: websites.length
      },
      websites,
      topPages,
      topCountries,
      trafficSources,
      recentSessions: decoratedSessions,
      recentEvents: decoratedEvents,
      websitePerformance: websitePerformance.sort((left, right) => right.pageViews - left.pageViews),
      charts: {
        pageViewTrends: pageViewTrendRows.map((row) => ({
          date: row._id,
          label: buildDateLabel(row._id),
          value: Number(row.value || 0)
        })),
        realtimeActivity: buildFiveMinuteBuckets(realtimeEvents),
        countryBreakdown: topCountries.map((item) => ({ name: item.name, value: item.value })),
        sourceBreakdown: trafficSources.map((item) => ({ name: item.name, value: item.value })),
        websitePerformance: websitePerformance
          .sort((left, right) => right.pageViews - left.pageViews)
          .map((item) => ({
            name: item.name,
            value: item.pageViews
          }))
      }
    };
  });
};
