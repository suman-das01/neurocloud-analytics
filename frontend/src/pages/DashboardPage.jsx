import {
  Activity,
  ArrowUpRight,
  DollarSign,
  FileText,
  Plus,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import AnalyticsEntryModal from '../components/AnalyticsEntryModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import GlassCard from '../components/GlassCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import StatCard from '../components/StatCard.jsx';
import TablePanel from '../components/TablePanel.jsx';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDuration,
  formatPercentage
} from '../utils/helpers.js';

const ChartsPanel = lazy(() => import('../components/ChartsPanel.jsx'));

function ChartsPanelFallback() {
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <LoadingSkeleton className="h-[360px] rounded-[28px]" />
        <LoadingSkeleton className="h-[360px] rounded-[28px]" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <LoadingSkeleton className="h-[280px] rounded-[28px]" />
        <LoadingSkeleton className="h-[280px] rounded-[28px]" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    workspace,
    overview,
    tracking,
    analyticsRecords,
    charts,
    reports,
    activity,
    loading,
    error,
    createAnalyticsEntry,
    createReport,
    submittingEntry,
    submittingReport
  } = useDashboard();
  const { pushToast } = useToast();
  const [entryModalOpen, setEntryModalOpen] = useState(false);

  const handleCreateEntry = useCallback(
    async (payload) => {
      try {
        await createAnalyticsEntry(payload);
        pushToast({
          type: 'success',
          title: 'Analytics entry added',
          message: 'Live workspace telemetry has been stored and synced to the dashboard.'
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Create entry failed',
          message: requestError.response?.data?.message || 'Unable to create this analytics entry.'
        });
        throw requestError;
      }
    },
    [createAnalyticsEntry, pushToast]
  );

  const handleGenerateQuickReport = useCallback(async () => {
    const today = new Date();
    const periodStart = new Date(today);
    periodStart.setDate(today.getDate() - 30);

    try {
      await createReport({
        title: '30 Day Performance Snapshot',
        periodStart: periodStart.toISOString().slice(0, 10),
        periodEnd: today.toISOString().slice(0, 10)
      });
      pushToast({
        type: 'success',
        title: 'Report generated',
        message: 'A new 30 day workspace report is ready in the reports hub.'
      });
    } catch (requestError) {
      pushToast({
        type: 'error',
        title: 'Report generation failed',
        message: requestError.response?.data?.message || 'Unable to generate a workspace report.'
      });
    }
  }, [createReport, pushToast]);

  const primaryStats = useMemo(
    () => [
      {
        title: 'Visitors',
        value: formatCompactNumber(overview?.totalVisitors || 0),
        subtitle: 'Global traffic across cloud properties',
        icon: Users,
        accent: 'cyan'
      },
      {
        title: 'Revenue',
        value: formatCurrency(overview?.totalRevenue || 0),
        subtitle: 'Subscription, services, and marketplace',
        icon: DollarSign,
        accent: 'mint'
      },
      {
        title: 'Active Users',
        value: formatCompactNumber(overview?.totalActiveUsers || 0),
        subtitle: 'Operators currently moving through product',
        icon: Activity,
        accent: 'cyan'
      },
      {
        title: 'Conversions',
        value: formatCompactNumber(overview?.totalConversions || 0),
        subtitle: `Rate ${formatPercentage(overview?.conversionRate || 0)}`,
        icon: Target,
        accent: 'pink'
      },
      {
        title: 'Growth',
        value: formatPercentage(overview?.averageGrowth || 0),
        subtitle: 'Average campaign momentum',
        icon: TrendingUp,
        accent: 'mint'
      }
    ],
    [overview]
  );

  const trackingStats = useMemo(
    () => [
      {
        title: 'Page Views',
        value: formatCompactNumber(tracking?.overview?.totalPageViews || 0),
        subtitle: 'External website page impressions',
        icon: Users,
        accent: 'cyan'
      },
      {
        title: 'Unique Visitors',
        value: formatCompactNumber(tracking?.overview?.uniqueVisitors || 0),
        subtitle: 'Distinct tracked visitor identities',
        icon: Activity,
        accent: 'pink'
      },
      {
        title: 'Realtime Visitors',
        value: formatCompactNumber(tracking?.overview?.realtimeVisitors || 0),
        subtitle: 'Active visitors in the last five minutes',
        icon: ArrowUpRight,
        accent: 'mint'
      },
      {
        title: 'Avg Session',
        value: formatDuration(tracking?.overview?.averageSessionDuration || 0),
        subtitle: `Bounce ${formatPercentage(tracking?.overview?.bounceRate || 0)}`,
        icon: TrendingUp,
        accent: 'cyan'
      }
    ],
    [tracking]
  );

  const recentActivity = useMemo(() => (activity || []).slice(0, 6), [activity]);
  const recentReports = useMemo(() => (reports || []).slice(0, 4), [reports]);
  const tableRecords = useMemo(() => analyticsRecords.slice(0, 5), [analyticsRecords]);

  if (!loading && error && !overview) {
    return <EmptyState title="Connection issue detected" description={error} />;
  }

  if (!loading && !overview) {
    return (
      <>
        <EmptyState
          title="No command data available"
          description="Your API is connected, but this account does not have analytics or revenue records yet."
          action={
            <button
              type="button"
              onClick={() => setEntryModalOpen(true)}
              className="rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90"
            >
              Add first analytics entry
            </button>
          }
        />
        <AnalyticsEntryModal
          open={entryModalOpen}
          onClose={() => setEntryModalOpen(false)}
          onSubmit={handleCreateEntry}
          submitting={submittingEntry}
          workspaceName={workspace?.name}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <GlassCard className="overflow-hidden">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-app-glow">Workspace Core</p>
            <h2 className="mt-2 font-display text-3xl text-app-text">
              {workspace?.name || 'NeuroCloud Analytics'}
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-app-muted">
              Track real visitors, conversions, revenue, and AI-backed recommendations inside the
              existing command deck.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setEntryModalOpen(true)}
              className="flex items-center justify-center gap-2 rounded-2xl border border-app-glow/30 bg-app-glow/10 px-5 py-3 text-sm font-semibold text-app-text transition hover:bg-app-glow/20"
            >
              <Plus size={16} />
              Add analytics entry
            </button>
            <button
              type="button"
              onClick={handleGenerateQuickReport}
              disabled={submittingReport}
              className="flex items-center justify-center gap-2 rounded-2xl border border-app-pink/30 bg-app-pink/10 px-5 py-3 text-sm font-semibold text-app-text transition hover:bg-app-pink/20 disabled:opacity-60"
            >
              <FileText size={16} />
              {submittingReport ? 'Generating...' : 'Generate 30D report'}
            </button>
          </div>
        </div>
      </GlassCard>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {loading
          ? Array.from({ length: 5 }).map((_, index) => (
              <LoadingSkeleton key={index} className="h-[170px] rounded-[28px]" />
            ))
          : primaryStats.map((card) => <StatCard key={card.title} {...card} />)}
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {trackingStats.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </section>

      <Suspense fallback={<ChartsPanelFallback />}>
        <ChartsPanel
          trafficData={charts?.trafficTrends || []}
          revenueData={charts?.revenueTrends || []}
          sourceData={charts?.sourceBreakdown || []}
          conversionData={charts?.conversionTrends || []}
          growthData={charts?.growthTrends || []}
          loading={loading}
        />
      </Suspense>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <GlassCard>
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Realtime Feed</p>
              <h3 className="mt-2 font-display text-2xl text-app-text">Workspace Activity</h3>
            </div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-app-muted">
              <ArrowUpRight size={14} />
              live socket sync
            </div>
          </div>

          <div className="space-y-3">
            {recentActivity.length ? (
              recentActivity.map((item, index) => (
                <div
                  key={`${item.type}-${item.createdAt}-${index}`}
                  className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <div>
                    <p className="font-semibold text-app-text">{item.title}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                      {item.type} | {item.subtitle}
                    </p>
                  </div>
                  <p className="text-sm text-app-muted">{formatDate(item.createdAt)}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Activity events will appear here as analytics, revenue, and reports update in
                realtime.
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Report Stack</p>
            <h3 className="mt-2 font-display text-2xl text-app-text">Recent Reports</h3>
          </div>

          <div className="space-y-3">
            {recentReports.length ? (
              recentReports.map((report) => (
                <div
                  key={report._id}
                  className="rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-app-text">{report.title}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                        {report.generatedBy} | {report.status}
                      </p>
                    </div>
                    <span className="rounded-full border border-app-pink/20 bg-app-pink/10 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-app-pink">
                      {formatPercentage(report.metrics?.growthPercentage || 0)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-app-muted">{report.summary}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Generate a workspace report to see AI-backed summaries and recommendations here.
              </div>
            )}
          </div>
        </GlassCard>
      </section>

      <TablePanel records={tableRecords} loading={loading} />

      <AnalyticsEntryModal
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        onSubmit={handleCreateEntry}
        submitting={submittingEntry}
        workspaceName={workspace?.name}
      />
    </div>
  );
}
