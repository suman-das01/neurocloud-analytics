import { Activity, Filter, Plus, Radar, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AnalyticsEntryModal from '../components/AnalyticsEntryModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import GlassCard from '../components/GlassCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import PaginationControls from '../components/PaginationControls.jsx';
import StatCard from '../components/StatCard.jsx';
import TablePanel from '../components/TablePanel.jsx';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import { useUI } from '../hooks/useUI.js';
import { fetchAnalytics } from '../services/analyticsService.js';
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDuration,
  formatPercentage,
  getErrorMessage
} from '../utils/helpers.js';

const initialPagination = {
  page: 1,
  limit: 6,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false
};

export default function AnalyticsPage() {
  const { workspace, tracking, overview, createAnalyticsEntry, submittingEntry, error } =
    useDashboard();
  const { debouncedSearchQuery } = useUI();
  const { pushToast } = useToast();
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(initialPagination);
  const previousSearchRef = useRef(debouncedSearchQuery);

  const loadAnalyticsRecords = useCallback(
    async ({ nextPage = 1, force = false } = {}) => {
      setRecordsLoading(true);
      setRecordsError(null);

      try {
        const response = await fetchAnalytics(
          {
            page: nextPage,
            limit: initialPagination.limit,
            search: debouncedSearchQuery || undefined
          },
          { force }
        );

        setRecords(response.data.data || []);
        setPagination(response.data.pagination || initialPagination);
      } catch (requestError) {
        setRecordsError(getErrorMessage(requestError));
        setRecords([]);
        setPagination(initialPagination);
      } finally {
        setRecordsLoading(false);
      }
    },
    [debouncedSearchQuery]
  );

  useEffect(() => {
    const searchChanged = previousSearchRef.current !== debouncedSearchQuery;
    previousSearchRef.current = debouncedSearchQuery;

    if (searchChanged && page !== 1) {
      setPage(1);
      return;
    }

    loadAnalyticsRecords({ nextPage: searchChanged ? 1 : page }).catch(() => {});
  }, [debouncedSearchQuery, loadAnalyticsRecords, page]);

  const handleCreateEntry = useCallback(
    async (payload) => {
      try {
        await createAnalyticsEntry(payload);
        if (page !== 1) {
          setPage(1);
        } else {
          await loadAnalyticsRecords({ nextPage: 1, force: true });
        }
        pushToast({
          type: 'success',
          title: 'Signal captured',
          message: 'The analytics observatory now includes your new workspace metrics.'
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Signal creation failed',
          message: requestError.response?.data?.message || 'Unable to create this analytics entry.'
        });
        throw requestError;
      }
    },
    [createAnalyticsEntry, loadAnalyticsRecords, page, pushToast]
  );

  const hasRecords = records.length > 0;
  const resolvedError = recordsError || error;
  const topPages = tracking?.topPages || [];
  const topCountries = tracking?.topCountries || [];
  const trafficSources = tracking?.trafficSources || [];
  const recentSessions = tracking?.recentSessions || [];

  const analyticsCards = useMemo(
    () => [
      {
        title: 'Active Users',
        value: formatCompactNumber(overview?.totalActiveUsers || 0),
        subtitle: 'Live platform participation',
        icon: Activity,
        accent: 'cyan'
      },
      {
        title: 'Conversion Rate',
        value: formatPercentage(overview?.conversionRate || 0),
        subtitle: 'Pipeline performance efficiency',
        icon: Radar,
        accent: 'pink'
      },
      {
        title: 'Tracked Records',
        value: formatCompactNumber(pagination.total || records.length),
        subtitle: 'Telemetry nodes monitored',
        icon: Filter,
        accent: 'mint'
      }
    ],
    [overview, pagination.total, records.length]
  );

  if (!recordsLoading && !hasRecords && resolvedError) {
    return <EmptyState title="Analytics feed unavailable" description={resolvedError} />;
  }

  if (!recordsLoading && !hasRecords) {
    return (
      <>
        <EmptyState
          title="No analytics stream yet"
          description="Your API connection is live, but there are no analytics records for this account yet."
          action={
            <button
              type="button"
              onClick={() => setEntryModalOpen(true)}
              className="rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90"
            >
              Add analytics entry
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
      <GlassCard>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Signal Intake</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Live Analytics Matrix</h2>
            <p className="mt-3 max-w-2xl text-sm text-app-muted">
              Add traffic, conversion, revenue, and growth signals to{' '}
              {workspace?.name || 'your workspace'} while keeping the current command deck intact.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEntryModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-2xl border border-app-glow/30 bg-app-glow/10 px-5 py-3 text-sm font-semibold text-app-text transition hover:bg-app-glow/20"
          >
            <Plus size={16} />
            Add analytics entry
          </button>
        </div>
      </GlassCard>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {analyticsCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </section>

      {recordsLoading && !hasRecords ? (
        <LoadingSkeleton className="h-[360px] rounded-[28px]" />
      ) : (
        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Dataset View</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Analytics Matrix</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {records.map((record) => (
              <div
                key={record._id}
                className="rounded-3xl border border-white/10 bg-white/5 p-5 transition hover:border-app-glow/20"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-app-text">{record.campaignName || record.name}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-app-muted">
                      {record.trafficSource || record.source}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.25em] ${
                      record.status === 'critical'
                        ? 'bg-red-500/20 text-red-300'
                        : record.status === 'warning'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-app-mint/20 text-app-mint'
                    }`}
                  >
                    {record.status}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-app-muted">
                  <div>
                    <p>Visitors</p>
                    <p className="mt-1 text-lg font-semibold text-app-text">
                      {formatCompactNumber(record.visitors)}
                    </p>
                  </div>
                  <div>
                    <p>Conversions</p>
                    <p className="mt-1 text-lg font-semibold text-app-text">
                      {formatCompactNumber(record.conversions)}
                    </p>
                  </div>
                  <div>
                    <p>Growth</p>
                    <p className="mt-1 text-lg font-semibold text-app-text">
                      {formatPercentage(record.growthPercentage)}
                    </p>
                  </div>
                  <div>
                    <p>Revenue</p>
                    <p className="mt-1 text-lg font-semibold text-app-text">
                      {formatCurrency(record.revenue)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-app-muted">
                  <span>{formatDate(record.recordedAt)}</span>
                  <span className="flex items-center gap-2 text-app-mint">
                    <TrendingUp size={14} />
                    {formatCompactNumber(record.activeUsers)} active
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <PaginationControls
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              itemLabel="analytics records"
              loading={recordsLoading}
              onPrevious={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() =>
                setPage((current) => Math.min(pagination.totalPages || 1, current + 1))
              }
            />
          </div>
        </GlassCard>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Top Pages</p>
            <h3 className="mt-2 font-display text-2xl text-app-text">Visitor Routes</h3>
          </div>
          <div className="space-y-3">
            {topPages.length ? (
              topPages.map((item) => (
                <div
                  key={item.path}
                  className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <div>
                    <p className="font-semibold text-app-text">{item.path}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                      {formatCompactNumber(item.uniqueVisitors)} unique visitors
                    </p>
                  </div>
                  <span className="rounded-full border border-app-pink/20 bg-app-pink/10 px-3 py-1 text-sm font-semibold text-app-text">
                    {formatCompactNumber(item.pageViews)}
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Top pages will appear once your external websites begin sending visitor events.
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Audience Geography</p>
            <h3 className="mt-2 font-display text-2xl text-app-text">Top Countries</h3>
          </div>
          <div className="space-y-3">
            {topCountries.length ? (
              topCountries.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <div>
                    <p className="font-semibold text-app-text">{item.name}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                      {formatCompactNumber(item.uniqueVisitors || 0)} visitors
                    </p>
                  </div>
                  <span className="rounded-full border border-app-glow/20 bg-app-glow/10 px-3 py-1 text-sm font-semibold text-app-text">
                    {formatCompactNumber(item.value)}
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Country insights will populate as visitor IPs are recorded by the tracker.
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-mint">Traffic Sources</p>
            <h3 className="mt-2 font-display text-2xl text-app-text">Acquisition Mix</h3>
          </div>
          <div className="space-y-3">
            {trafficSources.length ? (
              trafficSources.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <p className="font-semibold capitalize text-app-text">{item.name}</p>
                  <span className="rounded-full border border-app-mint/20 bg-app-mint/10 px-3 py-1 text-sm font-semibold text-app-text">
                    {formatCompactNumber(item.value)}
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Acquisition sources appear after the tracker captures referrers and UTM traffic.
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-pink">User Sessions</p>
            <h3 className="mt-2 font-display text-2xl text-app-text">Recent Sessions</h3>
          </div>
          <div className="space-y-3">
            {recentSessions.length ? (
              recentSessions.map((session) => (
                <div
                  key={session._id}
                  className="grid gap-3 rounded-3xl border border-white/10 bg-white/5 px-4 py-4 md:grid-cols-[1.2fr_1fr_1fr_1fr]"
                >
                  <div>
                    <p className="font-semibold text-app-text">{session.websiteName}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                      {session.entryPath}
                    </p>
                  </div>
                  <div className="text-sm text-app-muted">
                    <p>{session.country || 'Unknown'}</p>
                    <p className="mt-1 uppercase">{session.source || 'direct'}</p>
                  </div>
                  <div className="text-sm text-app-muted">
                    <p>{formatCompactNumber(session.pageViews)} views</p>
                    <p className="mt-1">{formatCompactNumber(session.clicks)} clicks</p>
                  </div>
                  <div className="text-sm text-app-muted">
                    <p>{formatDuration(session.durationSeconds)}</p>
                    <p className="mt-1">{formatDate(session.lastActivityAt)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-app-muted">
                Session records will appear here as soon as the tracker script goes live on a connected website.
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      <TablePanel records={records} loading={recordsLoading} />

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
