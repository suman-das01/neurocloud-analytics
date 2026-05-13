export const formatCompactNumber = (value) =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(Number(value || 0));

export const formatCurrency = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(Number(value || 0));

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

export const formatRelativeTime = (value) => {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const diffSeconds = Math.round(diffMs / 1000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  const ranges = [
    { unit: 'day', seconds: 86400 },
    { unit: 'hour', seconds: 3600 },
    { unit: 'minute', seconds: 60 }
  ];

  for (const range of ranges) {
    if (Math.abs(diffSeconds) >= range.seconds) {
      return formatter.format(Math.round(diffSeconds / range.seconds), range.unit);
    }
  }

  return formatter.format(diffSeconds, 'second');
};

export const truncateText = (value = '', maxLength = 96) =>
  value.length > maxLength ? `${value.slice(0, maxLength - 1)}...` : value;

export const formatPercentage = (value) => `${Number(value || 0).toFixed(2)}%`;

export const formatDuration = (seconds) => {
  const totalSeconds = Math.max(0, Math.round(Number(seconds || 0)));
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds % 60;

  if (!minutes) {
    return `${remainder}s`;
  }

  if (minutes < 60) {
    return `${minutes}m ${remainder}s`;
  }

  const hours = Math.floor(minutes / 60);
  const minuteRemainder = minutes % 60;
  return `${hours}h ${minuteRemainder}m`;
};

export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  'Unable to communicate with the backend right now.';

export const buildTrafficChartData = (records) =>
  records.slice(0, 8).reverse().map((record) => ({
    label: new Date(record.recordedAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    }),
    value: record.visitors || 0
  }));

export const buildRevenueChartData = (records) =>
  records.slice(0, 6).reverse().map((record) => ({
    label: new Date(record.periodStart).toLocaleDateString('en-US', {
      month: 'short'
    }),
    value: record.amount || 0
  }));

export const buildSourceBreakdown = (records) => {
  const totals = records.reduce((accumulator, record) => {
    const key = record.trafficSource || record.source || 'custom';
    accumulator[key] = (accumulator[key] || 0) + (record.visitors || 0);
    return accumulator;
  }, {});

  return Object.entries(totals).map(([name, value]) => ({
    name,
    value
  }));
};

export const buildMockAnalyticsRecords = () => [
  {
    _id: 'analytics-1',
    name: 'Acquisition Cluster Alpha',
    source: 'aws',
    category: 'traffic',
    visitors: 64000,
    activeUsers: 12100,
    conversions: 2800,
    bounceRate: 29.4,
    avgSessionDuration: 394,
    cost: 42000,
    status: 'healthy',
    recordedAt: '2026-05-01T00:00:00.000Z'
  },
  {
    _id: 'analytics-2',
    name: 'Retention Stream Beta',
    source: 'gcp',
    category: 'engagement',
    visitors: 58200,
    activeUsers: 10800,
    conversions: 2250,
    bounceRate: 33.1,
    avgSessionDuration: 346,
    cost: 31000,
    status: 'healthy',
    recordedAt: '2026-05-03T00:00:00.000Z'
  },
  {
    _id: 'analytics-3',
    name: 'Conversion Reactor',
    source: 'mixpanel',
    category: 'performance',
    visitors: 40250,
    activeUsers: 7900,
    conversions: 1980,
    bounceRate: 25.9,
    avgSessionDuration: 422,
    cost: 18900,
    status: 'warning',
    recordedAt: '2026-05-05T00:00:00.000Z'
  },
  {
    _id: 'analytics-4',
    name: 'Cloud Spend Sentinel',
    source: 'azure',
    category: 'cost',
    visitors: 51320,
    activeUsers: 9200,
    conversions: 1710,
    bounceRate: 37.2,
    avgSessionDuration: 301,
    cost: 53600,
    status: 'critical',
    recordedAt: '2026-05-07T00:00:00.000Z'
  },
  {
    _id: 'analytics-5',
    name: 'Demand Engine Prime',
    source: 'datadog',
    category: 'security',
    visitors: 71130,
    activeUsers: 11240,
    conversions: 2640,
    bounceRate: 30.5,
    avgSessionDuration: 466,
    cost: 43900,
    status: 'healthy',
    recordedAt: '2026-05-10T00:00:00.000Z'
  }
];

export const buildMockRevenueRecords = () => [
  {
    _id: 'revenue-1',
    title: 'Enterprise Annual Contracts',
    source: 'subscription',
    amount: 182000,
    expenses: 42000,
    profit: 140000,
    currency: 'USD',
    growthRate: 14.2,
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-01-31T00:00:00.000Z'
  },
  {
    _id: 'revenue-2',
    title: 'Services Expansion Revenue',
    source: 'services',
    amount: 96000,
    expenses: 28000,
    profit: 68000,
    currency: 'USD',
    growthRate: 10.5,
    periodStart: '2026-02-01T00:00:00.000Z',
    periodEnd: '2026-02-28T00:00:00.000Z'
  },
  {
    _id: 'revenue-3',
    title: 'Marketplace Add-ons',
    source: 'marketplace',
    amount: 124000,
    expenses: 36000,
    profit: 88000,
    currency: 'USD',
    growthRate: 18.4,
    periodStart: '2026-03-01T00:00:00.000Z',
    periodEnd: '2026-03-31T00:00:00.000Z'
  }
];

export const buildMockInsights = () => ({
  generated: false,
  summary:
    'Traffic and revenue momentum remain strong, but cloud spend concentration around one monitoring stream deserves immediate optimization.',
  risks: [
    'Azure cost telemetry is rising faster than conversion gains.',
    'One performance segment is sliding into warning status and should be investigated.'
  ],
  opportunities: [
    'Shift campaign budget toward the highest-converting acquisition cluster.',
    'Use retention patterns to build targeted upsell sequences for active power users.'
  ],
  recommendations: [
    'Audit the highest-cost analytics source and cap unnecessary compute.',
    'Launch an experiment focused on conversion paths with the longest session duration.',
    'Bundle premium services around marketplace customers with positive growth momentum.'
  ]
});
