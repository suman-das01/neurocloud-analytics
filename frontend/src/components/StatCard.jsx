import { memo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import GlassCard from './GlassCard.jsx';

function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan' }) {
  const accentClasses = {
    cyan: 'from-app-glow/30 to-app-glow/5 text-app-glow',
    pink: 'from-app-pink/30 to-app-pink/5 text-app-pink',
    mint: 'from-app-mint/30 to-app-mint/5 text-app-mint'
  };

  return (
    <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.2 }}>
      <GlassCard className="h-full overflow-hidden">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-app-muted">{title}</p>
            <p className="mt-3 font-display text-3xl text-app-text">{value}</p>
            <p className="mt-2 text-sm text-app-muted">{subtitle}</p>
          </div>
          <div
            className={`rounded-3xl bg-gradient-to-br p-4 ${accentClasses[accent] || accentClasses.cyan}`}
          >
            <Icon size={20} />
          </div>
        </div>
        <div className="mt-6 flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-app-muted">
          <ArrowUpRight size={14} />
          real-time dashboard signal
        </div>
      </GlassCard>
    </motion.div>
  );
}

export default memo(StatCard);
