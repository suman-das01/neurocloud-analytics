import Analytics from '../models/Analytics.js';
import Report from '../models/Report.js';
import Revenue from '../models/Revenue.js';
import { getOrSetCache } from './cacheService.js';
import { buildTrackingWorkspaceSnapshot } from './trackingService.js';

const safeNumber = (value) => {
  const normalized = Number(value || 0);
  return Number.isFinite(normalized) ? normalized : 0;
};

const round = (value, digits = 2) => Number(safeNumber(value).toFixed(digits));

const buildTrafficSourceSummary = (items = []) => {
  const total = items.reduce((sum, item) => sum + safeNumber(item.value), 0);

  return items.slice(0, 4).map((item) => ({
    name: item.name,
    value: safeNumber(item.value),
    sharePercentage: total > 0 ? round((safeNumber(item.value) / total) * 100) : 0
  }));
};

const getTrendDirection = (records = [], accessor) => {
  if (records.length < 4) {
    return 'stable';
  }

  const midpoint = Math.floor(records.length / 2);
  const previousValue = records
    .slice(0, midpoint)
    .reduce((sum, item) => sum + safeNumber(accessor(item)), 0);
  const recentValue = records
    .slice(midpoint)
    .reduce((sum, item) => sum + safeNumber(accessor(item)), 0);

  if (recentValue > previousValue * 1.08) {
    return 'up';
  }

  if (recentValue < previousValue * 0.92) {
    return 'down';
  }

  return 'stable';
};

const buildGrowthExtremes = (analyticsRecords = []) => {
  const sorted = [...analyticsRecords].sort(
    (left, right) => safeNumber(right.growthPercentage) - safeNumber(left.growthPercentage)
  );

  return {
    bestCampaigns: sorted.slice(0, 3).map((record) => ({
      name: record.campaignName || record.name,
      growthPercentage: round(record.growthPercentage),
      conversions: safeNumber(record.conversions),
      visitors: safeNumber(record.visitors)
    })),
    weakestCampaigns: sorted.slice(-3).reverse().map((record) => ({
      name: record.campaignName || record.name,
      growthPercentage: round(record.growthPercentage),
      conversions: safeNumber(record.conversions),
      visitors: safeNumber(record.visitors)
    }))
  };
};

const buildRevenueHighlights = (revenueRecords = []) => {
  const latest = revenueRecords[0] || null;
  const topSource = revenueRecords.reduce((accumulator, record) => {
    const source = record.source || 'other';
    accumulator[source] = (accumulator[source] || 0) + safeNumber(record.amount);
    return accumulator;
  }, {});

  const bestSource = Object.entries(topSource).sort((left, right) => right[1] - left[1])[0];

  return {
    latestRevenue: latest ? safeNumber(latest.amount) : 0,
    latestProfit: latest ? safeNumber(latest.profit) : 0,
    trendDirection: getTrendDirection([...revenueRecords].reverse(), (record) => record.amount),
    strongestSource: bestSource
      ? {
          name: bestSource[0],
          revenue: safeNumber(bestSource[1])
        }
      : null
  };
};

const buildConversionHighlights = (analyticsRecords = [], overview = {}) => {
  const sortedByConversions = [...analyticsRecords].sort(
    (left, right) => safeNumber(right.conversions) - safeNumber(left.conversions)
  );

  return {
    totalConversions: safeNumber(overview.totalConversions),
    conversionRate: round(overview.conversionRate),
    bestCampaign: sortedByConversions[0]
      ? {
          name: sortedByConversions[0].campaignName || sortedByConversions[0].name,
          conversions: safeNumber(sortedByConversions[0].conversions),
          visitors: safeNumber(sortedByConversions[0].visitors),
          growthPercentage: round(sortedByConversions[0].growthPercentage)
        }
      : null,
    weakestCampaign: sortedByConversions[sortedByConversions.length - 1]
      ? {
          name:
            sortedByConversions[sortedByConversions.length - 1].campaignName ||
            sortedByConversions[sortedByConversions.length - 1].name,
          conversions: safeNumber(sortedByConversions[sortedByConversions.length - 1].conversions),
          visitors: safeNumber(sortedByConversions[sortedByConversions.length - 1].visitors),
          growthPercentage: round(
            sortedByConversions[sortedByConversions.length - 1].growthPercentage
          )
        }
      : null
  };
};

const buildExecutiveSignals = ({
  analyticsRecords = [],
  revenueRecords = [],
  reports = [],
  trackingSnapshot = {},
  analyticsAggregate = {},
  revenueAggregate = {}
}) => {
  const overview = {
    totalVisitors: safeNumber(analyticsAggregate.totalVisitors),
    totalActiveUsers: safeNumber(analyticsAggregate.totalActiveUsers),
    totalConversions: safeNumber(analyticsAggregate.totalConversions),
    totalCost: safeNumber(analyticsAggregate.totalCost),
    totalRevenue: safeNumber(revenueAggregate.totalRevenue),
    totalExpenses: safeNumber(revenueAggregate.totalExpenses),
    totalProfit: safeNumber(revenueAggregate.totalProfit),
    averageGrowth:
      safeNumber(analyticsAggregate.records) > 0
        ? round(analyticsAggregate.totalGrowth / safeNumber(analyticsAggregate.records))
        : 0,
    conversionRate:
      safeNumber(analyticsAggregate.totalVisitors) > 0
        ? round(
            (safeNumber(analyticsAggregate.totalConversions) /
              safeNumber(analyticsAggregate.totalVisitors)) *
              100
          )
        : 0,
    totalPageViews: safeNumber(trackingSnapshot.overview?.totalPageViews),
    uniqueVisitors: safeNumber(trackingSnapshot.overview?.uniqueVisitors),
    realtimeVisitors: safeNumber(trackingSnapshot.overview?.realtimeVisitors),
    averageSessionDuration: round(trackingSnapshot.overview?.averageSessionDuration || 0),
    bounceRate: round(trackingSnapshot.overview?.bounceRate || 0),
    totalWebsites: safeNumber(trackingSnapshot.overview?.totalWebsites)
  };

  const growthExtremes = buildGrowthExtremes(analyticsRecords);
  const revenueHighlights = buildRevenueHighlights(revenueRecords);
  const conversionHighlights = buildConversionHighlights(analyticsRecords, overview);

  const alerts = [];
  const topSource = trackingSnapshot.trafficSources?.[0];
  const secondSource = trackingSnapshot.trafficSources?.[1];
  const totalSourceTraffic = (trackingSnapshot.trafficSources || []).reduce(
    (sum, item) => sum + safeNumber(item.value),
    0
  );
  const topSourceShare =
    totalSourceTraffic > 0 ? (safeNumber(topSource?.value) / totalSourceTraffic) * 100 : 0;

  if (overview.bounceRate >= 60) {
    alerts.push(
      `Bounce rate is elevated at ${overview.bounceRate}%, which suggests landing-page or acquisition friction.`
    );
  }

  if (overview.averageGrowth < 0) {
    alerts.push(
      `Average growth is negative at ${overview.averageGrowth}%, which signals a weakening acquisition or retention trend.`
    );
  }

  if (overview.conversionRate > 0 && overview.conversionRate < 2) {
    alerts.push(
      `Conversion rate is only ${overview.conversionRate}%, so acquisition quality or funnel efficiency likely needs attention.`
    );
  }

  if (topSource && topSourceShare >= 65) {
    alerts.push(
      `${topSource.name} drives ${round(topSourceShare)}% of tracked traffic, which creates source concentration risk.`
    );
  }

  if (growthExtremes.weakestCampaigns[0]?.growthPercentage < 0) {
    alerts.push(
      `${growthExtremes.weakestCampaigns[0].name} is the weakest recent campaign at ${growthExtremes.weakestCampaigns[0].growthPercentage}% growth.`
    );
  }

  return {
    overview,
    revenue: {
      ...revenueHighlights,
      totalRevenue: overview.totalRevenue,
      totalProfit: overview.totalProfit,
      averageGrowth: overview.averageGrowth
    },
    conversions: conversionHighlights,
    traffic: {
      topSources: buildTrafficSourceSummary(trackingSnapshot.trafficSources || []),
      topPages: (trackingSnapshot.topPages || []).slice(0, 4).map((item) => ({
        path: item.path,
        pageViews: safeNumber(item.pageViews),
        uniqueVisitors: safeNumber(item.uniqueVisitors)
      })),
      topCountries: (trackingSnapshot.topCountries || []).slice(0, 4).map((item) => ({
        name: item.name,
        value: safeNumber(item.value),
        uniqueVisitors: safeNumber(item.uniqueVisitors)
      })),
      sourceGap: topSource && secondSource
        ? `${topSource.name} is leading ${secondSource.name} by ${safeNumber(topSource.value) - safeNumber(secondSource.value)} tracked sessions.`
        : ''
    },
    growth: growthExtremes,
    reports: reports.slice(0, 3).map((report) => ({
      title: report.title,
      summary: report.summary,
      revenue: safeNumber(report.metrics?.revenue),
      conversions: safeNumber(report.metrics?.conversions),
      growthPercentage: round(report.metrics?.growthPercentage)
    })),
    alerts
  };
};

export const buildAssistantWorkspaceSummary = async (user) => {
  const ownerId = user._id.toString();
  const cacheKey = `assistant:${ownerId}:summary`;

  return getOrSetCache(cacheKey, 15000, async () => {
    const [
      analyticsRecords,
      revenueRecords,
      reports,
      trackingSnapshot,
      analyticsAggregateRows,
      revenueAggregateRows
    ] = await Promise.all([
      Analytics.find({ owner: user._id })
        .sort({ recordedAt: -1 })
        .limit(18)
        .select(
          'name campaignName source trafficSource visitors activeUsers conversions growthPercentage revenue status recordedAt'
        )
        .lean(),
      Revenue.find({ owner: user._id })
        .sort({ periodStart: -1 })
        .limit(12)
        .select('title source amount expenses profit growthRate periodStart periodEnd')
        .lean(),
      Report.find({ owner: user._id })
        .sort({ createdAt: -1 })
        .limit(4)
        .select('title summary metrics generatedBy status createdAt')
        .lean(),
      buildTrackingWorkspaceSnapshot(user._id),
      Analytics.aggregate([
        { $match: { owner: user._id } },
        {
          $group: {
            _id: null,
            totalVisitors: { $sum: '$visitors' },
            totalActiveUsers: { $sum: '$activeUsers' },
            totalConversions: { $sum: '$conversions' },
            totalGrowth: { $sum: '$growthPercentage' },
            totalCost: { $sum: '$cost' },
            records: { $sum: 1 }
          }
        }
      ]),
      Revenue.aggregate([
        { $match: { owner: user._id } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$amount' },
            totalExpenses: { $sum: '$expenses' },
            totalProfit: { $sum: '$profit' },
            records: { $sum: 1 }
          }
        }
      ])
    ]);

    const analyticsAggregate = analyticsAggregateRows[0] || {};
    const revenueAggregate = revenueAggregateRows[0] || {};

    return {
      workspace: {
        name: user.workspace?.name || user.company || 'NeuroCloud Workspace',
        industry: user.workspace?.industry || 'SaaS',
        description: user.workspace?.description || '',
        timezone: user.workspace?.timezone || 'UTC',
        currency: user.workspace?.currency || 'USD'
      },
      signals: buildExecutiveSignals({
        analyticsRecords,
        revenueRecords,
        reports,
        trackingSnapshot,
        analyticsAggregate,
        revenueAggregate
      }),
      recentAnalytics: analyticsRecords.slice(0, 6).map((record) => ({
        name: record.campaignName || record.name,
        source: record.trafficSource || record.source,
        visitors: safeNumber(record.visitors),
        conversions: safeNumber(record.conversions),
        growthPercentage: round(record.growthPercentage),
        revenue: safeNumber(record.revenue),
        status: record.status
      })),
      recentRevenue: revenueRecords.slice(0, 5).map((record) => ({
        title: record.title,
        source: record.source,
        amount: safeNumber(record.amount),
        profit: safeNumber(record.profit),
        growthRate: round(record.growthRate)
      })),
      dataAvailability: {
        analyticsRecords: safeNumber(analyticsAggregate.records),
        revenueRecords: safeNumber(revenueAggregate.records),
        reports: reports.length,
        trackedWebsites: safeNumber(trackingSnapshot.overview?.totalWebsites)
      }
    };
  });
};
