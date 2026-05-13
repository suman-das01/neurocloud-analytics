import { memo } from 'react';
import GlassCard from './GlassCard.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';
import { formatCompactNumber, formatCurrency, formatDate } from '../utils/helpers.js';

function TablePanel({ records, loading }) {
  if (loading) {
    return <LoadingSkeleton className="h-[360px] rounded-[28px]" />;
  }

  if (!records.length) {
    return (
      <GlassCard>
        <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Telemetry Feed</p>
          <h3 className="mt-3 font-display text-2xl text-app-text">No Analytics Signals Yet</h3>
          <p className="mt-3 max-w-md text-app-muted">
            Create your first workspace entry to populate this live analytics table.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="overflow-hidden">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Telemetry Feed</p>
          <h3 className="mt-2 font-display text-2xl text-app-text">Top Analytics Records</h3>
        </div>
      </div>

      <div className="scrollbar-thin overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-app-muted">
              <th className="pb-4 pr-6 font-medium">Signal</th>
              <th className="pb-4 pr-6 font-medium">Source</th>
              <th className="pb-4 pr-6 font-medium">Visitors</th>
              <th className="pb-4 pr-6 font-medium">Conversions</th>
              <th className="pb-4 pr-6 font-medium">Cost</th>
              <th className="pb-4 pr-6 font-medium">Recorded</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record._id} className="border-b border-white/5 text-app-text/90">
                <td className="py-4 pr-6">
                  <div>
                    <p className="font-semibold text-app-text">
                      {record.campaignName || record.name}
                    </p>
                    <p className="text-xs uppercase tracking-[0.25em] text-app-muted">
                      {record.category}
                    </p>
                  </div>
                </td>
                <td className="py-4 pr-6 capitalize text-app-muted">
                  {record.trafficSource || record.source}
                </td>
                <td className="py-4 pr-6">{formatCompactNumber(record.visitors)}</td>
                <td className="py-4 pr-6">{formatCompactNumber(record.conversions)}</td>
                <td className="py-4 pr-6">{formatCurrency(record.cost)}</td>
                <td className="py-4 pr-6 text-app-muted">{formatDate(record.recordedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}

export default memo(TablePanel);
