import { memo } from 'react';
import { motion } from 'framer-motion';

function EmptyState({ title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel rounded-[28px] border border-dashed border-white/10 p-8 text-center"
    >
      <div className="mx-auto mb-4 h-20 w-20 rounded-full border border-app-glow/20 bg-app-glow/10" />
      <h3 className="font-display text-2xl text-app-text">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-app-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </motion.div>
  );
}

export default memo(EmptyState);
