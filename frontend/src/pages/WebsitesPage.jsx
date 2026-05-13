import { Copy, Globe, Plus, RadioTower, ShieldCheck, Trash2 } from 'lucide-react';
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
  createWebsiteRequest,
  deleteWebsiteRequest,
  fetchWebsites,
  updateWebsiteRequest
} from '../services/websiteService.js';
import {
  formatCompactNumber,
  formatDateTime,
  getErrorMessage
} from '../utils/helpers.js';

const initialForm = {
  name: '',
  domain: ''
};

const initialPagination = {
  page: 1,
  limit: 6,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false
};

export default function WebsitesPage() {
  const { tracking, refreshDashboard } = useDashboard();
  const { pushToast } = useToast();
  const { debouncedSearchQuery } = useUI();
  const [form, setForm] = useState(initialForm);
  const [websites, setWebsites] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submittingWebsite, setSubmittingWebsite] = useState(false);
  const [updatingWebsiteId, setUpdatingWebsiteId] = useState(null);
  const [deletingWebsiteId, setDeletingWebsiteId] = useState(null);
  const previousSearchRef = useRef(debouncedSearchQuery);

  const loadWebsites = useCallback(
    async ({ nextPage = 1, force = false } = {}) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetchWebsites(
          {
            page: nextPage,
            limit: initialPagination.limit,
            search: debouncedSearchQuery || undefined
          },
          { force }
        );

        setWebsites(response.data.data || []);
        setPagination(response.data.pagination || initialPagination);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
        setWebsites([]);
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

    loadWebsites({ nextPage: searchChanged ? 1 : page }).catch(() => {});
  }, [debouncedSearchQuery, loadWebsites, page]);

  const handleChange = useCallback((event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  }, []);

  const handleCreate = useCallback(
    async (event) => {
      event.preventDefault();
      setSubmittingWebsite(true);

      try {
        await createWebsiteRequest(form);
        await refreshDashboard({ force: true });
        if (page !== 1) {
          setPage(1);
        } else {
          await loadWebsites({ nextPage: 1, force: true });
        }
        setForm(initialForm);
        pushToast({
          type: 'success',
          title: 'Website connected',
          message: 'A new project and tracking script are ready for deployment.'
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Website creation failed',
          message: requestError.response?.data?.message || 'Unable to create this website.'
        });
      } finally {
        setSubmittingWebsite(false);
      }
    },
    [form, loadWebsites, page, pushToast, refreshDashboard]
  );

  const handleToggleActive = useCallback(
    async (website) => {
      setUpdatingWebsiteId(website._id);

      try {
        await updateWebsiteRequest(website._id, { isActive: !website.isActive });
        await Promise.all([
          loadWebsites({ nextPage: page, force: true }),
          refreshDashboard({ force: true })
        ]);
        pushToast({
          type: 'success',
          title: website.isActive ? 'Tracking paused' : 'Tracking resumed',
          message: `${website.name} has been updated successfully.`
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Website update failed',
          message: requestError.response?.data?.message || 'Unable to update this website.'
        });
      } finally {
        setUpdatingWebsiteId(null);
      }
    },
    [loadWebsites, page, pushToast, refreshDashboard]
  );

  const handleDelete = useCallback(
    async (websiteId) => {
      setDeletingWebsiteId(websiteId);

      try {
        await deleteWebsiteRequest(websiteId);
        await Promise.all([
          loadWebsites({ nextPage: page, force: true }),
          refreshDashboard({ force: true })
        ]);
        pushToast({
          type: 'success',
          title: 'Website deleted',
          message: 'The website project and related tracking data were removed.'
        });
      } catch (requestError) {
        pushToast({
          type: 'error',
          title: 'Delete failed',
          message: requestError.response?.data?.message || 'Unable to delete this website.'
        });
      } finally {
        setDeletingWebsiteId(null);
      }
    },
    [loadWebsites, page, pushToast, refreshDashboard]
  );

  const handleCopy = useCallback(async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      pushToast({
        type: 'success',
        title: `${label} copied`,
        message: 'The tracking code is ready to paste into your external website.'
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Copy failed',
        message: 'Clipboard access is unavailable in this browser session.'
      });
    }
  }, [pushToast]);

  const websiteCards = useMemo(
    () => [
      {
        title: 'Websites',
        value: formatCompactNumber(tracking?.overview?.totalWebsites || pagination.total || websites.length),
        subtitle: 'Tracked projects connected',
        icon: Globe,
        accent: 'cyan'
      },
      {
        title: 'Page Views',
        value: formatCompactNumber(tracking?.overview?.totalPageViews || 0),
        subtitle: 'Visitor events collected',
        icon: RadioTower,
        accent: 'pink'
      },
      {
        title: 'Realtime Visitors',
        value: formatCompactNumber(tracking?.overview?.realtimeVisitors || 0),
        subtitle: 'Currently active visitor identities',
        icon: ShieldCheck,
        accent: 'mint'
      },
      {
        title: 'Unique Visitors',
        value: formatCompactNumber(tracking?.overview?.uniqueVisitors || 0),
        subtitle: 'Distinct tracked visitors',
        icon: Globe,
        accent: 'cyan'
      }
    ],
    [tracking, pagination.total, websites.length]
  );

  if (!loading && !websites.length && error) {
    return <EmptyState title="Website projects are unavailable" description={error} />;
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {websiteCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </section>

      <GlassCard>
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Project Manager</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Connect External Websites</h2>
            <p className="mt-3 max-w-2xl text-sm text-app-muted">
              Create a website project, receive a unique tracking script, and start streaming visitor telemetry into the current dashboard.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_1.2fr_auto]">
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
            placeholder="Marketing Site"
          />
          <input
            type="text"
            name="domain"
            value={form.domain}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
            placeholder="example.com"
          />
          <button
            type="submit"
            disabled={submittingWebsite}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
          >
            <Plus size={16} />
            {submittingWebsite ? 'Creating...' : 'Add website'}
          </button>
        </form>
      </GlassCard>

      {loading && !websites.length ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <LoadingSkeleton className="h-[320px] rounded-[28px]" />
          <LoadingSkeleton className="h-[320px] rounded-[28px]" />
        </div>
      ) : websites.length ? (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            {websites.map((website) => (
              <GlassCard key={website._id} className="h-full">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-app-glow">
                      {website.isActive ? 'Tracking live' : 'Tracking paused'}
                    </p>
                    <h3 className="mt-2 font-display text-2xl text-app-text">{website.name}</h3>
                    <p className="mt-2 text-sm text-app-muted">{website.domain}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(website._id)}
                    disabled={deletingWebsiteId === website._id}
                    className="rounded-2xl border border-app-pink/20 bg-app-pink/10 p-3 text-app-pink transition hover:bg-app-pink/20 disabled:opacity-60"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Tracking ID</p>
                    <p className="mt-2 font-mono text-sm text-app-text">{website.trackingId}</p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Last Seen</p>
                    <p className="mt-2 text-sm text-app-text">
                      {website.lastSeenAt ? formatDateTime(website.lastSeenAt) : 'No traffic yet'}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Page Views</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatCompactNumber(website.stats?.pageViews || 0)}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <p className="text-app-muted">Unique Visitors</p>
                    <p className="mt-2 text-xl font-semibold text-app-text">
                      {formatCompactNumber(website.stats?.uniqueVisitors || 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="rounded-3xl border border-white/10 bg-[#081124]/80 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-app-glow">Script URL</p>
                    <p className="mt-3 break-all font-mono text-xs text-app-text/90">
                      {website.scriptUrl}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(website.scriptUrl, 'Script URL')}
                      className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-app-text transition hover:bg-white/10"
                    >
                      <Copy size={14} />
                      Copy script URL
                    </button>
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-[#081124]/80 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-app-pink">Embed Snippet</p>
                    <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-app-text/90">
                      {website.embedSnippet}
                    </pre>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(website.embedSnippet, 'Embed snippet')}
                        className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-app-text transition hover:bg-white/10"
                      >
                        <Copy size={14} />
                        Copy embed code
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(website)}
                        disabled={updatingWebsiteId === website._id}
                        className="rounded-2xl border border-app-glow/30 bg-app-glow/10 px-4 py-2 text-sm font-semibold text-app-text transition hover:bg-app-glow/20 disabled:opacity-60"
                      >
                        {website.isActive ? 'Pause tracking' : 'Resume tracking'}
                      </button>
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>

          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            itemLabel="websites"
            loading={loading}
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => Math.min(pagination.totalPages || 1, current + 1))}
          />
        </>
      ) : (
        <EmptyState
          title="No websites connected yet"
          description="Create your first website project to generate a unique tracker script and start collecting realtime visitor data."
        />
      )}
    </div>
  );
}
