import { Banknote, BarChart3, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import GlassCard from '../components/GlassCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import PaginationControls from '../components/PaginationControls.jsx';
import StatCard from '../components/StatCard.jsx';
import { useUI } from '../hooks/useUI.js';
import { fetchRevenue, fetchRevenueSummary } from '../services/revenueService.js';
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatPercentage,
  getErrorMessage
} from '../utils/helpers.js';

const initialPagination = {
  page: 1,
  limit: 8,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false
};

const emptySummary = {
  totalRevenue: 0,
  totalExpenses: 0,
  totalProfit: 0,
  records: 0
};

export default function RevenuePage() {
  const { debouncedSearchQuery } = useUI();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(emptySummary);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(initialPagination);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState(null);
  const previousSearchRef = useRef(debouncedSearchQuery);

  const loadRevenueRecords = useCallback(
    async ({ nextPage = 1, force = false } = {}) => {
      setRecordsLoading(true);
      setError(null);

      try {
        const response = await fetchRevenue(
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
        setError(getErrorMessage(requestError));
        setRecords([]);
        setPagination(initialPagination);
      } finally {
        setRecordsLoading(false);
      }
    },
    [debouncedSearchQuery]
  );

  const loadRevenueSummary = useCallback(async ({ force = false } = {}) => {
    setSummaryLoading(true);

    try {
      const response = await fetchRevenueSummary({ force });
      setSummary(response.data.data || emptySummary);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setSummary(emptySummary);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    const searchChanged = previousSearchRef.current !== debouncedSearchQuery;
    previousSearchRef.current = debouncedSearchQuery;

    if (searchChanged && page !== 1) {
      setPage(1);
      return;
    }

    loadRevenueRecords({ nextPage: searchChanged ? 1 : page }).catch(() => {});
  }, [debouncedSearchQuery, loadRevenueRecords, page]);

  useEffect(() => {
    loadRevenueSummary().catch(() => {});
  }, [loadRevenueSummary]);

  const hasRecords = records.length > 0;
  const pageLoading = recordsLoading && !hasRecords;
  const statsLoading = summaryLoading && summary.records === 0;

  const revenueCards = useMemo(
    () => [
      {
        title: 'Total Revenue',
        value: formatCurrency(summary.totalRevenue || 0),
        subtitle: 'Gross value recorded',
        icon: Banknote,
        accent: 'mint'
      },
      {
        title: 'Total Profit',
        value: formatCurrency(summary.totalProfit || 0),
        subtitle: 'Net performance across periods',
        icon: TrendingUp,
        accent: 'cyan'
      },
      {
        title: 'Records',
        value: formatCompactNumber(summary.records || pagination.total || records.length),
        subtitle: 'Tracked revenue intervals',
        icon: BarChart3,
        accent: 'pink'
      }
    ],
    [summary, pagination.total, records.length]
  );

  if (!recordsLoading && !hasRecords && error) {
    return <EmptyState title="Revenue data unavailable" description={error} />;
  }

  if (!recordsLoading && !hasRecords) {
    return (
      <EmptyState
        title="No revenue records yet"
        description="Your API connection is live, but there are no revenue records for this account yet."
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(statsLoading ? Array.from({ length: 3 }) : revenueCards).map((card, index) =>
          statsLoading ? (
            <LoadingSkeleton key={index} className="h-[170px] rounded-[28px]" />
          ) : (
            <StatCard key={card.title} {...card} />
          )
        )}
      </section>

      {pageLoading ? (
        <LoadingSkeleton className="h-[360px] rounded-[28px]" />
      ) : (
        <GlassCard>
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Finance Grid</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Revenue Ledger</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {records.map((record) => (
              <div key={record._id} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-app-text">{record.title}</h3>
                    <p className="mt-1 text-xs uppercase tracking-[0.25em] text-app-muted">
                      {record.source}
                    </p>
                  </div>
                  <div className="rounded-full border border-app-mint/20 bg-app-mint/10 px-3 py-1 text-xs text-app-mint">
                    {record.currency}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-app-muted">Revenue</p>
                    <p className="mt-1 text-xl font-semibold text-app-text">
                      {formatCurrency(record.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-app-muted">Profit</p>
                    <p className="mt-1 text-xl font-semibold text-app-text">
                      {formatCurrency(record.profit)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-app-muted">Expenses</p>
                    <p className="mt-1 text-xl font-semibold text-app-text">
                      {formatCurrency(record.expenses)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-app-muted">Growth</p>
                    <p className="mt-1 text-xl font-semibold text-app-text">
                      {formatPercentage(record.growthRate)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between text-sm text-app-muted">
                  <span>{formatDate(record.periodStart)}</span>
                  <span>{formatDate(record.periodEnd)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <PaginationControls
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              itemLabel="revenue records"
              loading={recordsLoading}
              onPrevious={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() =>
                setPage((current) => Math.min(pagination.totalPages || 1, current + 1))
              }
            />
          </div>
        </GlassCard>
      )}
    </div>
  );
}
