import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Bot, Sparkles } from 'lucide-react';
import GlassCard from './GlassCard.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';

function renderList(items) {
  if (!items?.length) {
    return <p className="text-sm text-app-muted">No items available yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-app-text/90"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function AssistantPanel({ insights, loading }) {
  const anomalyItems = useMemo(
    () => (insights?.anomalies?.length ? insights.anomalies : insights?.growthRecommendations),
    [insights]
  );

  return (
    <GlassCard className="overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-app-glow">AI Analyst</p>
          <h3 className="mt-2 font-display text-2xl text-app-text">Gemini Command Center</h3>
        </div>
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
          className="rounded-2xl border border-app-glow/30 bg-app-glow/10 p-3 text-app-glow"
        >
          <Bot size={24} />
        </motion.div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          <LoadingSkeleton className="h-16 rounded-2xl" />
          <LoadingSkeleton className="h-24 rounded-2xl" />
          <LoadingSkeleton className="h-24 rounded-2xl" />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-app-pink/20 bg-gradient-to-br from-app-pink/10 to-app-glow/5 p-5">
            <div className="mb-3 flex items-center gap-2 text-app-pink">
              <Sparkles size={18} />
              <span className="text-xs uppercase tracking-[0.25em]">Executive Summary</span>
            </div>
            <p className="text-sm leading-7 text-app-text/90">
              {insights?.summary ||
                insights?.insight ||
                'Run your backend with a configured Gemini API key to receive live AI-generated insights here.'}
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-glow">Traffic Analysis</h4>
              <p className="mt-3 text-sm leading-7 text-app-text/90">
                {insights?.trafficAnalysis || 'Traffic analysis will appear here once Gemini processes visitor tracking data.'}
              </p>
            </section>
            <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-pink">Bounce Analysis</h4>
              <p className="mt-3 text-sm leading-7 text-app-text/90">
                {insights?.bounceAnalysis || 'Bounce analysis becomes available after real visitor sessions are recorded.'}
              </p>
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-4">
            <section className="space-y-3">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-glow">Risks</h4>
              {renderList(insights?.risks)}
            </section>
            <section className="space-y-3">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-mint">Opportunities</h4>
              {renderList(insights?.opportunities)}
            </section>
            <section className="space-y-3">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-pink">Actions</h4>
              {renderList(insights?.recommendations)}
            </section>
            <section className="space-y-3">
              <h4 className="text-xs uppercase tracking-[0.3em] text-app-mint">Anomalies</h4>
              {renderList(anomalyItems)}
            </section>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

export default memo(AssistantPanel);
