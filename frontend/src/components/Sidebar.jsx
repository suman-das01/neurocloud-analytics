import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  ChartColumnBig,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Settings2,
  TrendingUp,
  X
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useUI } from '../hooks/useUI.js';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analytics', label: 'Analytics', icon: ChartColumnBig },
  { to: '/revenue', label: 'Revenue', icon: TrendingUp },
  { to: '/websites', label: 'Websites', icon: Globe },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/settings', label: 'Settings', icon: Settings2 }
];

export default function Sidebar() {
  const { logout, user } = useAuth();
  const { sidebarOpen, setSidebarOpen } = useUI();

  return (
    <AnimatePresence>
      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen ? 0 : -320 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="fixed inset-y-0 left-0 z-40 w-[280px] border-r border-white/10 bg-[#050814]/85 p-5 backdrop-blur-3xl lg:translate-x-0"
      >
        <div className="flex h-full flex-col">
          <div className="mb-8 flex items-start justify-between">
            <div>
              <p className="font-display text-2xl text-gradient">NeuroCloud</p>
              <p className="mt-2 text-sm text-app-muted">SaaS analytics command deck</p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-2xl border border-white/10 bg-white/5 p-2 text-app-text lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <div className="glass-panel glow-border mb-8 rounded-[28px] p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">System Mode</p>
            <h3 className="mt-3 font-display text-xl text-app-text">Quantum Sync Online</h3>
            <p className="mt-3 text-sm text-app-muted">
              Streaming live telemetry, revenue intelligence, and predictive assistant outputs.
            </p>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-[11px] uppercase tracking-[0.25em] text-app-muted">Workspace</p>
              <p className="mt-2 text-sm font-semibold text-app-text">
                {user?.workspace?.name || user?.company || 'NeuroCloud Analytics'}
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${
                    isActive
                      ? 'bg-gradient-to-r from-app-glow/20 to-app-pink/15 text-app-text shadow-neon'
                      : 'text-app-muted hover:bg-white/5 hover:text-app-text'
                  }`
                }
              >
                <Icon size={18} />
                <span className="font-semibold tracking-wide">{label}</span>
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={logout}
            className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-app-pink/30 bg-app-pink/10 px-4 py-3 text-sm font-semibold text-app-text transition hover:bg-app-pink/20"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
