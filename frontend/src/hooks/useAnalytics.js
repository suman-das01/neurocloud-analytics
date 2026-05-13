import { useDashboard } from './useDashboard.js';

export function useAnalytics() {
  const { analyticsRecords, charts, overview, loading, error } = useDashboard();

  return {
    analyticsRecords,
    trends: charts?.trafficTrends || [],
    overview,
    loading,
    error
  };
}
