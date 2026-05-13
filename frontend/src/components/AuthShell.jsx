import { motion } from 'framer-motion';

export default function AuthShell({ title, subtitle, children, aside }) {
  return (
    <div className="relative flex min-h-screen overflow-hidden bg-app-base">
      <div className="absolute inset-0 bg-aurora opacity-90" />
      <div className="absolute inset-0 bg-hero-grid bg-[size:36px_36px] opacity-10" />

      <div className="relative z-10 grid min-h-screen w-full lg:grid-cols-[1.1fr_0.9fr]">
        <div className="hidden items-center px-10 py-12 lg:flex xl:px-16">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="glass-panel glow-border relative w-full max-w-2xl rounded-[32px] p-10"
          >
            {aside}
          </motion.div>
        </div>

        <div className="relative flex items-center justify-center px-5 py-10 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="glass-panel w-full max-w-md rounded-[32px] border border-white/10 p-7 shadow-glass sm:p-8"
          >
            <div className="mb-8">
              <p className="text-xs uppercase tracking-[0.4em] text-app-glow">NeuroCloud</p>
              <h1 className="mt-3 font-display text-3xl text-app-text">{title}</h1>
              <p className="mt-3 text-base text-app-muted">{subtitle}</p>
            </div>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
