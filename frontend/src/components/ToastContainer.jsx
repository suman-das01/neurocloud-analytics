import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useToast } from '../hooks/useToast.js';

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertCircle
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-3">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = icons[toast.type] || icons.info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="pointer-events-auto rounded-2xl border border-white/10 bg-[#091126]/95 p-4 shadow-glass"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-app-glow">
                  <Icon size={18} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-app-text">{toast.title}</p>
                  <p className="mt-1 text-sm text-app-muted">{toast.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="text-xs uppercase tracking-[0.2em] text-app-muted"
                >
                  Close
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
