import { FileText, Sparkles, TrendingUp, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import GlassCard from '../components/GlassCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import PaginationControls from '../components/PaginationControls.jsx';
import StatCard from '../components/StatCard.jsx';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import { useUI } from '../hooks/useUI.js';
import {
  createReportRequest,
  deleteReportRequest,
  fetchReports
} from '../services/reportService.js';
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatPercentage,
  getErrorMessage
} from '../utils/helpers.js';

const buildInitialReportForm = () => {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 30);

  return {
    title: '30 Day Executive Report',
    periodStart: start.toISOString().slice(0, 10),
    periodEnd: today.toISOString().slice(0, 10)
  };
};

const initialPagination = {
  page: 1,
  limit: 6,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false
};

export default function ReportsPage() {
  const { refreshDashboard } = useDashboard();
  const { pushToast } = useToast();
  const { debouncedSearchQuery } = useUI();
  const [form, setForm] = useState(buildInitialReportForm);
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState(initialPagination);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState(null);
  const previousSearchRef = useRef(debouncedSearchQuery);

  const loadReports = useCallback(
    async ({ nextPage = 1, force = false } = {}) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetchReports(
          {
            page: nextPage,
            limit: initialPagination.limit,
            search: debouncedSearchQuery || undefined
          },
          { force }
        );

        setReports(response.data.data || []);
        setPagination(response.data.pagination || initialPagination);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
        setReports([]);
        setPagination(initialPagination);
      } finally {
        setLoading(false);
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

    loadReports({ nextPage: searchChanged ? 1 : page }).catch(() => {});
  }, [debouncedSearchQuery, loadReports, page]);

  const handleChange = useCallback((event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setSubmittingReport(true);

      try {
        await createReportRequest(form);
        await refreshDashboard({ force: true });
        if (page !== 1) {
          setPage(1);
        } else {
          await loadReports({ nextPage: 1, force: true });
        }
        pushToast({
          type: 'success',
          title: 'Report generated',
          message: 'A fresh analytics report has been added to your workspace.'
        });
        setForm(buildInitialReportForm());
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Report generation failed',
          message:
            requestError.response?.data?.message || 'Unable to generate a report right now.'
        });
      } finally {
        setSubmittingReport(false);
      }
    },
    [form, loadReports, page, pushToast, refreshDashboard]
  );

  const handleDelete = useCallback(
    async (reportId) => {
      setDeletingReportId(reportId);

      try {
        await deleteReportRequest(reportId);
        await Promise.all([
          loadReports({ nextPage: page, force: true }),
          refreshDashboard({ force: true })
        ]);
        pushToast({
          type: 'success',
          title: 'Report removed',
          message: 'The selected report has been deleted from this workspace.'
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Delete failed',
          message: requestError.response?.data?.message || 'Unable to remove this report.'
        });
      } finally {
        setDeletingReportId(null);
      }
    },
    [loadReports, page, pushToast, refreshDashboard]
  );

  const aiReports = useMemo(
    () => reports.filter((report) => report.generatedBy === 'ai').length,
    [reports]
  );
  const latestRevenue = reports[0]?.metrics?.revenue || 0;

  if (!loading && !reports.length && error) {
    return <EmptyState title="Reports are unavailable" description={error} />;
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Reports"
          value={formatCompactNumber(pagination.total || reports.length)}
          subtitle="Workspace intelligence snapshots"
          icon={FileText}
          accent="cyan"
        />
        <StatCard
          title="AI Generated"
          value={formatCompactNumber(aiReports)}
          subtitle="Gemini-assisted executive summaries"
          icon={Sparkles}
          accent="pink"
        />
        <StatCard
          title="Latest Revenue"
          value={formatCurrency(latestRevenue)}
          subtitle="Revenue captured in the newest report"
          icon={TrendingUp}
          accent="mint"
        />
      </section>

      <GlassCard>
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Report Engine</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Generate Executive Report</h2>
            <p className="mt-3 max-w-2xl text-sm text-app-muted">
              Turn live MongoDB analytics into a polished workspace summary without changing the current dashboard design.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
            placeholder="Board Ready Growth Summary"
          />
          <input
            type="date"
            name="periodStart"
            value={form.periodStart}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
          />
          <input
            type="date"
            name="periodEnd"
            value={form.periodEnd}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
          />
          <button
            type="submit"
            disabled={submittingReport}
            className="rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
          >
            {submittingReport ? 'Generating...' : 'Generate'}
          </button>
        </form>
      </GlassCard>

      {loading && !reports.length ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <LoadingSkeleton className="h-[260px] rounded-[28px]" />
          <LoadingSkeleton className="h-[260px] rounded-[28px]" />
        </div>
      ) : reports.length ? (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            {reports.map((report) => (
              <GlassCard key={report._id} className="h-full">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-app-glow">{report.status}</p>
                    <h3 className="mt-2 font-display text-2xl text-app-text">{report.title}</h3>
                    <p className="mt-3 text-sm text-app-muted">
                      {formatDate(report.periodStart)} to {formatDate(report.periodEnd)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(report._id)}
                    disabled={deletingReportId === report._id}
                    className="rounded-2xl border border-app-pink/20 bg-app-pink/10 p-3 text-app-pink transition hover:bg-app-pink/20 disabled:opacity-60"
                    title="Delete report"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <p className="mt-5 text-sm leading-7 text-app-text/90">{report.summary}</p>

                <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Visitors</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatCompactNumber(report.metrics?.visitors || 0)}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Revenue</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatCurrency(report.metrics?.revenue || 0)}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Conversions</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatCompactNumber(report.metrics?.conversions || 0)}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Growth</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatPercentage(report.metrics?.growthPercentage || 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-3">
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-app-glow">Risks</p>
                    <ul className="mt-3 space-y-2 text-sm text-app-muted">
                      {(report.insights?.risks || []).slice(0, 2).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-app-mint">Opportunities</p>
                    <ul className="mt-3 space-y-2 text-sm text-app-muted">
                      {(report.insights?.opportunities || []).slice(0, 2).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-app-pink">Recommendations</p>
                    <ul className="mt-3 space-y-2 text-sm text-app-muted">
                      {(report.insights?.recommendations || []).slice(0, 2).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>

          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            itemLabel="reports"
            loading={loading}
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => Math.min(pagination.totalPages || 1, current + 1))}
          />
        </>
      ) : (
        <EmptyState
          title="No reports generated yet"
          description="Create your first executive report to capture revenue, growth, and Gemini recommendations for this workspace."
        />
      )}
    </div>
  );
}
