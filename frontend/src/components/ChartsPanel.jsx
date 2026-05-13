import { memo, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import GlassCard from './GlassCard.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';
import { formatCompactNumber, formatCurrency, formatPercentage } from '../utils/helpers.js';

const sourceColors = ['#20d3ff', '#ff4fd8', '#59f7c0', '#7a6cff', '#ffb84d'];

const ChartTooltip = memo(function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#091025]/95 px-4 py-3 text-sm shadow-glass">
      <p className="mb-1 text-app-muted">{label}</p>
      <p className="font-semibold text-app-text">{formatter(payload[0].value)}</p>
    </div>
  );
});

const ChartFallback = memo(function ChartFallback({ message }) {
  return (
    <div className="flex h-full items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/5 px-6 text-center text-sm text-app-muted">
      {message}
    </div>
  );
});

const ChartShell = memo(function ChartShell({ loading, children }) {
  if (loading) {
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

  return children;
});

function ChartsPanel({
  trafficData,
  revenueData,
  sourceData,
  conversionData,
  growthData,
  loading
}) {
  const sourceLegend = useMemo(
    () =>
      sourceData.map((entry, index) => ({
        ...entry,
        color: sourceColors[index % sourceColors.length]
      })),
    [sourceData]
  );

  return (
    <ChartShell loading={loading}>
      <div className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <GlassCard>
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Trend Signal</p>
                <h3 className="mt-2 font-display text-2xl text-app-text">Traffic Pulse</h3>
              </div>
              <div className="rounded-full border border-app-glow/20 bg-app-glow/10 px-3 py-1 text-xs text-app-glow">
                MongoDB live view
              </div>
            </div>

            <div className="h-[300px]">
              {trafficData?.length ? (
                <ResponsiveContainer width="100%" height="100%" debounce={120}>
                  <AreaChart data={trafficData}>
                    <defs>
                      <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#20d3ff" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="#20d3ff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#89a2d9" tickLine={false} axisLine={false} />
                    <YAxis stroke="#89a2d9" tickLine={false} axisLine={false} />
                    <Tooltip
                      formatter={(value) => formatCompactNumber(value)}
                      content={<ChartTooltip formatter={formatCompactNumber} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#20d3ff"
                      strokeWidth={3}
                      fill="url(#trafficGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <ChartFallback message="Traffic data will render here once your workspace has recorded analytics entries." />
              )}
            </div>
          </GlassCard>

          <div className="grid gap-5">
            <GlassCard>
              <div className="mb-5">
                <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Revenue Flow</p>
                <h3 className="mt-2 font-display text-xl text-app-text">Profit Matrix</h3>
              </div>
              <div className="h-[180px]">
                {revenueData?.length ? (
                  <ResponsiveContainer width="100%" height="100%" debounce={120}>
                    <AreaChart data={revenueData}>
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ff4fd8" stopOpacity={0.55} />
                          <stop offset="100%" stopColor="#ff4fd8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="label" stroke="#89a2d9" tickLine={false} axisLine={false} />
                      <YAxis hide />
                      <Tooltip
                        formatter={(value) => formatCurrency(value)}
                        content={<ChartTooltip formatter={formatCurrency} />}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#ff4fd8"
                        strokeWidth={3}
                        fill="url(#revenueGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartFallback message="Revenue trends will appear when workspace revenue data is available." />
                )}
              </div>
            </GlassCard>

            <GlassCard>
              <div className="mb-5">
                <p className="text-xs uppercase tracking-[0.3em] text-app-mint">Acquisition Grid</p>
                <h3 className="mt-2 font-display text-xl text-app-text">Source Mix</h3>
              </div>
              <div className="h-[180px]">
                {sourceData?.length ? (
                  <ResponsiveContainer width="100%" height="100%" debounce={120}>
                    <PieChart>
                      <Pie
                        data={sourceData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={74}
                        paddingAngle={4}
                      >
                        {sourceLegend.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCompactNumber(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartFallback message="Source mix will appear after signals start arriving from campaigns and channels." />
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                {sourceLegend.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-2 text-xs text-app-muted">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    {entry.name}
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <GlassCard>
            <div className="mb-5">
              <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Conversion Grid</p>
              <h3 className="mt-2 font-display text-xl text-app-text">Conversion Arc</h3>
            </div>
            <div className="h-[220px]">
              {conversionData?.length ? (
                <ResponsiveContainer width="100%" height="100%" debounce={120}>
                  <AreaChart data={conversionData}>
                    <defs>
                      <linearGradient id="conversionGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#59f7c0" stopOpacity={0.52} />
                        <stop offset="100%" stopColor="#59f7c0" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#89a2d9" tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip
                      formatter={(value) => formatCompactNumber(value)}
                      content={<ChartTooltip formatter={formatCompactNumber} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#59f7c0"
                      strokeWidth={3}
                      fill="url(#conversionGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <ChartFallback message="Conversion analytics will appear after your first completed tracking interval." />
              )}
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-5">
              <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Growth Signal</p>
              <h3 className="mt-2 font-display text-xl text-app-text">Growth Vector</h3>
            </div>
            <div className="h-[220px]">
              {growthData?.length ? (
                <ResponsiveContainer width="100%" height="100%" debounce={120}>
                  <AreaChart data={growthData}>
                    <defs>
                      <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffb84d" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#ffb84d" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#89a2d9" tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip
                      formatter={(value) => formatPercentage(value)}
                      content={<ChartTooltip formatter={formatPercentage} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#ffb84d"
                      strokeWidth={3}
                      fill="url(#growthGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <ChartFallback message="Growth tracking becomes visible as soon as campaign performance percentages are stored." />
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </ChartShell>
  );
}

export default memo(ChartsPanel);
