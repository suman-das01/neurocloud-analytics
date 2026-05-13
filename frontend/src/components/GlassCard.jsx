import { memo } from 'react';

function GlassCard({ children, className = '' }) {
  return (
    <div className={`glass-panel rounded-[28px] p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

export default memo(GlassCard);
