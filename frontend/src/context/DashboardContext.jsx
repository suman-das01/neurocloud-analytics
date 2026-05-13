import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { fetchAIInsights } from '../services/aiService.js';
import {
  createDashboardEntry,
  fetchDashboardActivity,
  fetchDashboardSnapshot
} from '../services/dashboardService.js';
import { createReportRequest, deleteReportRequest } from '../services/reportService.js';
import {
  createWebsiteRequest,
  deleteWebsiteRequest,
  updateWebsiteRequest
} from '../services/websiteService.js';
import { getErrorMessage } from '../utils/helpers.js';
import { AuthContext } from './AuthContext.jsx';

export const DashboardContext = createContext(null);

const emptyCharts = {
  trafficTrends: [],
  revenueTrends: [],
  conversionTrends: [],
  growthTrends: [],
  sourceBreakdown: [],
  countryBreakdown: [],
  realtimeActivity: [],
  websitePerformance: []
};

const fallbackInsights = {
  generated: false,
  summary:
    'Gemini insights are unavailable right now. Confirm GEMINI_API_KEY is configured in the backend environment.',
  risks: [],
  opportunities: [],
  recommendations: [],
  trafficAnalysis: '',
  bounceAnalysis: '',
  growthRecommendations: [],
  anomalies: []
};

export function DashboardProvider({ children }) {
  const { isAuthenticated, authReady } = useContext(AuthContext);
  const insightsRef = useRef(fallbackInsights);
  const pendingDashboardRequestRef = useRef(null);
  const pendingInsightsRequestRef = useRef(null);
  const [workspace, setWorkspace] = useState(null);
  const [overview, setOverview] = useState(null);
  const [analyticsRecords, setAnalyticsRecords] = useState([]);
  const [revenueRecords, setRevenueRecords] = useState([]);
  const [tracking, setTracking] = useState(null);
  const [charts, setCharts] = useState(emptyCharts);
  const [reports, setReports] = useState([]);
  const [activity, setActivity] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [submittingEntry, setSubmittingEntry] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [submittingWebsite, setSubmittingWebsite] = useState(false);
  const [updatingWebsiteId, setUpdatingWebsiteId] = useState(null);
  const [deletingReportId, setDeletingReportId] = useState(null);
  const [deletingWebsiteId, setDeletingWebsiteId] = useState(null);
  const [error, setError] = useState(null);
  const [insightsError, setInsightsError] = useState(null);

  const resetDashboard = useCallback(() => {
    setWorkspace(null);
    setOverview(null);
    setAnalyticsRecords([]);
    setRevenueRecords([]);
    setTracking(null);
    setCharts(emptyCharts);
    setReports([]);
    setActivity([]);
    setInsights(null);
    insightsRef.current = fallbackInsights;
    pendingDashboardRequestRef.current = null;
    pendingInsightsRequestRef.current = null;
    setError(null);
    setInsightsError(null);
    setLoading(false);
    setInsightsLoading(false);
    setSubmittingEntry(false);
    setSubmittingReport(false);
    setSubmittingWebsite(false);
    setUpdatingWebsiteId(null);
    setDeletingReportId(null);
    setDeletingWebsiteId(null);
  }, []);

  const loadDashboard = useCallback(
    async ({ silent = false, force = false } = {}) => {
      if (!isAuthenticated) {
        resetDashboard();
        return null;
      }

      if (pendingDashboardRequestRef.current && !force) {
        return pendingDashboardRequestRef.current;
      }

      const requestPromise = (async () => {
        if (!silent) {
          setLoading(true);
          setError(null);
        }

        try {
          const [dashboardResponse, activityResponse] = await Promise.all([
            fetchDashboardSnapshot({ force }),
            fetchDashboardActivity({ force })
          ]);

          const dashboardData = dashboardResponse.data.data || {};
          const nextCharts = {
            ...emptyCharts,
            ...(dashboardData.charts || {})
          };

          startTransition(() => {
            setWorkspace(dashboardData.workspace || null);
            setOverview(dashboardData.overview || null);
            setAnalyticsRecords(dashboardData.recentAnalytics || []);
            setRevenueRecords(dashboardData.recentRevenue || []);
            setTracking(dashboardData.tracking || null);
            setCharts(nextCharts);
            setReports(dashboardData.recentReports || []);
            setActivity(activityResponse.data.data || []);
          });

          return dashboardData;
        } catch (requestError) {
          if (!silent) {
            setError(getErrorMessage(requestError));
          }

          throw requestError;
        } finally {
          if (!silent) {
            setLoading(false);
          }
        }
      })();

      pendingDashboardRequestRef.current = requestPromise;

      try {
        return await requestPromise;
      } finally {
        if (pendingDashboardRequestRef.current === requestPromise) {
          pendingDashboardRequestRef.current = null;
        }
      }
    },
    [isAuthenticated, resetDashboard]
  );

  const loadInsights = useCallback(
    async ({ force = false } = {}) => {
      if (!isAuthenticated) {
        setInsights(null);
        setInsightsError(null);
        return fallbackInsights;
      }

      if (pendingInsightsRequestRef.current && !force) {
        return pendingInsightsRequestRef.current;
      }

      const requestPromise = (async () => {
        setInsightsLoading(true);
        setInsightsError(null);

        try {
          const response = await fetchAIInsights({ force });
          const nextInsights = {
            ...fallbackInsights,
            ...(response.data.data || {})
          };

          insightsRef.current = nextInsights;
          setInsights(nextInsights);
          return nextInsights;
        } catch (requestError) {
          const fallbackValue = insightsRef.current || fallbackInsights;
          setInsights(fallbackValue);
          setInsightsError(getErrorMessage(requestError));
          throw requestError;
        } finally {
          setInsightsLoading(false);
        }
      })();

      pendingInsightsRequestRef.current = requestPromise;

      try {
        return await requestPromise;
      } finally {
        if (pendingInsightsRequestRef.current === requestPromise) {
          pendingInsightsRequestRef.current = null;
        }
      }
    },
    [isAuthenticated]
  );

  const createAnalyticsWorkspaceEntry = useCallback(
    async (payload) => {
      setSubmittingEntry(true);

      try {
        const response = await createDashboardEntry(payload);
        await loadDashboard({ force: true });
        return response.data.data;
      } finally {
        setSubmittingEntry(false);
      }
    },
    [loadDashboard]
  );

  const createWorkspaceReport = useCallback(
    async (payload) => {
      setSubmittingReport(true);

      try {
        const response = await createReportRequest(payload);
        await loadDashboard({ force: true });
        return response.data.data;
      } finally {
        setSubmittingReport(false);
      }
    },
    [loadDashboard]
  );

  const deleteWorkspaceReport = useCallback(
    async (reportId) => {
      setDeletingReportId(reportId);

      try {
        await deleteReportRequest(reportId);
        await loadDashboard({ force: true });
      } finally {
        setDeletingReportId(null);
      }
    },
    [loadDashboard]
  );

  const createWebsite = useCallback(
    async (payload) => {
      setSubmittingWebsite(true);

      try {
        const response = await createWebsiteRequest(payload);
        await loadDashboard({ force: true });
        return response.data.data;
      } finally {
        setSubmittingWebsite(false);
      }
    },
    [loadDashboard]
  );

  const updateWebsite = useCallback(
    async (websiteId, payload) => {
      setUpdatingWebsiteId(websiteId);

      try {
        const response = await updateWebsiteRequest(websiteId, payload);
        await loadDashboard({ force: true });
        return response.data.data;
      } finally {
        setUpdatingWebsiteId(null);
      }
    },
    [loadDashboard]
  );

  const deleteWebsite = useCallback(
    async (websiteId) => {
      setDeletingWebsiteId(websiteId);

      try {
        await deleteWebsiteRequest(websiteId);
        await loadDashboard({ force: true });
      } finally {
        setDeletingWebsiteId(null);
      }
    },
    [loadDashboard]
  );

  const refreshRealtimeDashboard = useCallback(async () => {
    try {
      await loadDashboard({ silent: true, force: true });
    } catch {}
  }, [loadDashboard]);

  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!isAuthenticated) {
      resetDashboard();
      return;
    }

    loadDashboard().catch(() => {});
  }, [authReady, isAuthenticated, loadDashboard, resetDashboard]);

  const contextValue = useMemo(
    () => ({
      workspace,
      overview,
      analyticsRecords,
      revenueRecords,
      tracking,
      charts,
      reports,
      activity,
      insights,
      loading,
      insightsLoading,
      submittingEntry,
      submittingReport,
      submittingWebsite,
      updatingWebsiteId,
      deletingReportId,
      deletingWebsiteId,
      error,
      insightsError,
      createAnalyticsEntry: createAnalyticsWorkspaceEntry,
      createReport: createWorkspaceReport,
      deleteReport: deleteWorkspaceReport,
      createWebsite,
      updateWebsite,
      deleteWebsite,
      loadInsights,
      refreshRealtimeDashboard,
      refreshDashboard: loadDashboard
    }),
    [
      workspace,
      overview,
      analyticsRecords,
      revenueRecords,
      tracking,
      charts,
      reports,
      activity,
      insights,
      loading,
      insightsLoading,
      submittingEntry,
      submittingReport,
      submittingWebsite,
      updatingWebsiteId,
      deletingReportId,
      deletingWebsiteId,
      error,
      insightsError,
      createAnalyticsWorkspaceEntry,
      createWorkspaceReport,
      deleteWorkspaceReport,
      createWebsite,
      updateWebsite,
      deleteWebsite,
      loadInsights,
      refreshRealtimeDashboard,
      loadDashboard
    ]
  );

  return <DashboardContext.Provider value={contextValue}>{children}</DashboardContext.Provider>;
}
