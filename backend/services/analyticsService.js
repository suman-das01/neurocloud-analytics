import { invalidateCacheByPrefix } from './cacheService.js';

const RANGE_TO_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90
};

const buildDailyBuckets = (records, dateAccessor, valueAccessor) => {
  const buckets = records.reduce((accumulator, record) => {
    const bucketKey = new Date(dateAccessor(record)).toISOString().slice(0, 10);
    accumulator[bucketKey] = (accumulator[bucketKey] || 0) + Number(valueAccessor(record) || 0);
    return accumulator;
  }, {});

  return Object.entries(buckets)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({
      label: new Date(date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      }),
      date,
      value
    }));
};

export const buildAnalyticsOverview = (analytics, revenue) => {
  const totals = analytics.reduce(
    (accumulator, item) => {
      accumulator.visitors += item.visitors || 0;
      accumulator.activeUsers += item.activeUsers || 0;
      accumulator.conversions += item.conversions || 0;
      accumulator.growth += Number(item.growthPercentage || 0);
      accumulator.cost += item.cost || 0;
      return accumulator;
    },
    {
      visitors: 0,
      activeUsers: 0,
      conversions: 0,
      growth: 0,
      cost: 0
    }
  );

  const revenueTotals = revenue.reduce(
    (accumulator, item) => {
      accumulator.revenue += item.amount || 0;
      accumulator.expenses += item.expenses || 0;
      accumulator.profit += item.profit || 0;
      return accumulator;
    },
    {
      revenue: 0,
      expenses: 0,
      profit: 0
    }
  );

  return {
    totalVisitors: totals.visitors,
    totalActiveUsers: totals.activeUsers,
    totalConversions: totals.conversions,
    totalCost: totals.cost,
    totalRevenue: revenueTotals.revenue,
    totalExpenses: revenueTotals.expenses,
    totalProfit: revenueTotals.profit,
    averageGrowth:
      analytics.length > 0 ? Number((totals.growth / analytics.length).toFixed(2)) : 0,
    conversionRate:
      totals.visitors > 0 ? Number(((totals.conversions / totals.visitors) * 100).toFixed(2)) : 0
  };
};

export const buildTimeSeries = (analytics, metric, range) => {
  const numberOfDays = RANGE_TO_DAYS[range] || 30;
  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - numberOfDays);

  return analytics
    .filter((item) => new Date(item.recordedAt) >= rangeStart)
    .map((item) => ({
      date: item.recordedAt,
      value: Number(item[metric] || 0),
      label: item.name
    }));
};

export const summarizeRecordsForGemini = (analytics, revenue, tracking = null) => ({
  analytics: analytics.map((item) => ({
    name: item.name,
    source: item.source,
    trafficSource: item.trafficSource,
    campaignName: item.campaignName,
    category: item.category,
    visitors: item.visitors,
    activeUsers: item.activeUsers,
    conversions: item.conversions,
    revenue: item.revenue,
    growthPercentage: item.growthPercentage,
    cost: item.cost,
    status: item.status,
    recordedAt: item.recordedAt
  })),
  revenue: revenue.map((item) => ({
    title: item.title,
    source: item.source,
    amount: item.amount,
    expenses: item.expenses,
    profit: item.profit,
    growthRate: item.growthRate,
    periodStart: item.periodStart,
    periodEnd: item.periodEnd
  })),
  tracking: tracking
    ? {
        overview: tracking.overview || {},
        websites: (tracking.websites || []).map((item) => ({
          name: item.name,
          domain: item.domain,
          trackingId: item.trackingId,
          lastSeenAt: item.lastSeenAt
        })),
        topPages: tracking.topPages || [],
        topCountries: tracking.topCountries || [],
        trafficSources: tracking.trafficSources || [],
        recentSessions: (tracking.recentSessions || []).map((item) => ({
          websiteName: item.websiteName,
          path: item.entryPath,
          source: item.source,
          country: item.country,
          pageViews: item.pageViews,
          durationSeconds: item.durationSeconds
        }))
      }
    : undefined
});

export const normalizeRevenueSource = (trafficSource = '') => {
  const value = trafficSource.toLowerCase();

  if (value.includes('ad') || value.includes('paid')) {
    return 'ads';
  }

  if (value.includes('market')) {
    return 'marketplace';
  }

  if (value.includes('service')) {
    return 'services';
  }

  return 'subscription';
};

export const buildDashboardSnapshot = (analytics, revenue, reports, tracking = null) => ({
  charts: {
    trafficTrends:
      tracking?.charts?.pageViewTrends?.length
        ? tracking.charts.pageViewTrends
        : buildDailyBuckets(analytics, (item) => item.recordedAt, (item) => item.visitors),
    conversionTrends: buildDailyBuckets(
      analytics,
      (item) => item.recordedAt,
      (item) => item.conversions
    ),
    growthTrends: buildDailyBuckets(
      analytics,
      (item) => item.recordedAt,
      (item) => item.growthPercentage
    ),
    revenueTrends: buildDailyBuckets(revenue, (item) => item.periodStart, (item) => item.amount),
    sourceBreakdown:
      tracking?.trafficSources?.length
        ? tracking.trafficSources.map((item) => ({ name: item.name, value: item.value }))
        : Object.entries(
            analytics.reduce((accumulator, item) => {
              const key = item.trafficSource || item.source || 'Unknown';
              accumulator[key] = (accumulator[key] || 0) + Number(item.visitors || 0);
              return accumulator;
            }, {})
          ).map(([name, value]) => ({ name, value })),
    countryBreakdown: tracking?.topCountries || [],
    realtimeActivity: tracking?.charts?.realtimeActivity || [],
    websitePerformance: tracking?.websitePerformance || []
  },
  tracking: tracking || {
    overview: {
      totalPageViews: 0,
      uniqueVisitors: 0,
      realtimeVisitors: 0,
      averageSessionDuration: 0,
      totalClicks: 0,
      bounceRate: 0,
      totalSessions: 0,
      totalWebsites: 0
    },
    websites: [],
    topPages: [],
    topCountries: [],
    trafficSources: [],
    recentSessions: [],
    recentEvents: [],
    websitePerformance: [],
    charts: {
      pageViewTrends: [],
      realtimeActivity: [],
      countryBreakdown: [],
      sourceBreakdown: [],
      websitePerformance: []
    }
  },
  recentAnalytics: analytics.slice(0, 8),
  recentRevenue: revenue.slice(0, 6),
  recentReports: reports.slice(0, 5)
});

export const emitDashboardUpdateByUser = (app, userId, eventName, payload) => {
  const io = app.get('io');
  const normalizedUserId = userId.toString();

  invalidateCacheByPrefix(`dashboard:${normalizedUserId}:`);
  invalidateCacheByPrefix(`tracking:${normalizedUserId}:`);
  if (!io) {
    return;
  }

  const event = {
    event: eventName,
    message: `${eventName.replace(':', ' ')} event received.`,
    payload,
    timestamp: new Date().toISOString()
  };

  io.to(normalizedUserId).emit(eventName, event);
  io.to(normalizedUserId).emit('dashboard:refresh', event);
};

export const emitDashboardUpdate = (req, eventName, payload) => {
  emitDashboardUpdateByUser(req.app, req.user._id, eventName, payload);
};
