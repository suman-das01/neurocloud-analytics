import Analytics from '../models/Analytics.js';
import Revenue from '../models/Revenue.js';
import Report from '../models/Report.js';
import { slugify } from '../utils/helpers.js';

const createStarterAnalytics = (user) => {
  const now = new Date();

  return Array.from({ length: 7 }).map((_, index) => {
    const recordedAt = new Date(now);
    recordedAt.setDate(now.getDate() - (6 - index));

    const visitors = 1200 + index * 175;
    const conversions = 48 + index * 9;
    const revenue = 1800 + index * 420;
    const activeUsers = 260 + index * 35;

    return {
      owner: user._id,
      workspaceName: user.workspace.name,
      name: `Campaign Pulse ${index + 1}`,
      source: index % 2 === 0 ? 'organic' : 'paid-social',
      trafficSource: index % 2 === 0 ? 'Organic Search' : 'Paid Social',
      campaignName: `Launch Vector ${index + 1}`,
      category: 'traffic',
      visitors,
      conversions,
      revenue,
      activeUsers,
      growthPercentage: 6 + index * 1.7,
      bounceRate: 28 + index,
      avgSessionDuration: 280 + index * 14,
      cost: 500 + index * 110,
      status: index >= 5 ? 'healthy' : 'warning',
      dateRangeStart: recordedAt,
      dateRangeEnd: recordedAt,
      recordedAt
    };
  });
};

const createStarterRevenue = (user) => {
  const months = [0, 1, 2].map((offset) => {
    const periodStart = new Date();
    periodStart.setMonth(periodStart.getMonth() - offset, 1);
    periodStart.setHours(0, 0, 0, 0);

    const periodEnd = new Date(periodStart);
    periodEnd.setMonth(periodStart.getMonth() + 1, 0);
    periodEnd.setHours(23, 59, 59, 999);

    return { periodStart, periodEnd };
  });

  return months.map(({ periodStart, periodEnd }, index) => ({
    owner: user._id,
    workspaceName: user.workspace.name,
    title: `Recurring Revenue Cycle ${index + 1}`,
    campaignName: `Launch Vector ${index + 1}`,
    source: index === 0 ? 'subscription' : index === 1 ? 'services' : 'marketplace',
    amount: 12000 + index * 3200,
    expenses: 4200 + index * 850,
    currency: user.workspace.currency || 'USD',
    growthRate: 10 + index * 2.4,
    notes: 'Starter dataset for new workspace onboarding.',
    periodStart,
    periodEnd
  }));
};

export const buildDefaultWorkspace = ({ name, company }) => {
  const workspaceName = company?.trim() || `${name?.trim() || 'NeuroCloud'} Analytics`;

  return {
    name: workspaceName,
    slug: slugify(workspaceName),
    industry: 'SaaS',
    description: 'Realtime analytics command center',
    timezone: 'UTC',
    currency: 'USD'
  };
};

export const seedStarterWorkspaceData = async (user) => {
  const analyticsRecords = createStarterAnalytics(user);
  const revenueRecords = createStarterRevenue(user);

  await Analytics.insertMany(analyticsRecords);
  await Revenue.insertMany(revenueRecords);

  await Report.create({
    owner: user._id,
    workspaceName: user.workspace.name,
    title: 'Workspace Launch Snapshot',
    status: 'generated',
    generatedBy: 'system',
    periodStart: analyticsRecords[0].recordedAt,
    periodEnd: analyticsRecords.at(-1).recordedAt,
    summary:
      'Starter workspace generated successfully. Early momentum is positive, and the growth runway is ready for live customer data.',
    metrics: {
      visitors: analyticsRecords.reduce((sum, item) => sum + item.visitors, 0),
      revenue: revenueRecords.reduce((sum, item) => sum + item.amount, 0),
      conversions: analyticsRecords.reduce((sum, item) => sum + item.conversions, 0),
      activeUsers: analyticsRecords.reduce((sum, item) => sum + item.activeUsers, 0),
      growthPercentage:
        Number(
          (
            analyticsRecords.reduce((sum, item) => sum + item.growthPercentage, 0) /
            analyticsRecords.length
          ).toFixed(2)
        ) || 0
    },
    insights: {
      risks: ['Starter metrics are simulated and should be replaced with live production signals.'],
      opportunities: ['Connect acquisition, revenue, and product data sources to unlock deeper insights.'],
      recommendations: ['Create your first live analytics entry to replace sample data with workspace-specific telemetry.']
    }
  });
};
