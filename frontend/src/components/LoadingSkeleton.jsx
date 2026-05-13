import { memo } from 'react';

function LoadingSkeleton({ className = '' }) {
  return <div className={`animate-pulseSoft rounded-2xl bg-white/10 ${className}`} />;
}

export default memo(LoadingSkeleton);
