import { useEffect, useState } from 'react';
import { Menu, MoonStar, Search, Sparkles } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useDashboard } from '../hooks/useDashboard.js';
import { useUI } from '../hooks/useUI.js';

const titles = {
  '/': 'Neural Ops Dashboard',
  '/analytics': 'Analytics Observatory',
  '/revenue': 'Revenue Reactor',
  '/websites': 'Visitor Tracking Grid',
  '/reports': 'Report Fabricator',
  '/assistant': 'AI Intelligence Hub',
  '/settings': 'Workspace Settings'
};

export default function Navbar() {
  const location = useLocation();
  const { user } = useAuth();
  const { overview } = useDashboard();
  const { setSidebarOpen, toggleTheme, themeMode, setSearchQuery } = useUI();
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    setSearchQuery(searchInput);
  }, [searchInput, setSearchQuery]);

  return (
    <header className="fixed left-0 right-0 top-0 z-20 px-4 pt-4 sm:px-6 lg:left-[280px] lg:px-8">
      <div className="glass-panel flex items-center justify-between gap-4 rounded-[28px] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-2xl border border-white/10 bg-white/5 p-3 text-app-text lg:hidden"
          >
            <Menu size={20} />
          </button>

          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-app-glow">Live Command</p>
            <h1 className="mt-1 font-display text-xl text-app-text sm:text-2xl">
              {titles[location.pathname] || 'NeuroCloud'}
            </h1>
          </div>
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <Search size={18} className="text-app-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search signals, campaigns, alerts..."
              className="w-full bg-transparent text-sm text-app-text outline-none placeholder:text-app-muted"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden rounded-2xl border border-app-mint/20 bg-app-mint/10 px-4 py-2 text-right sm:block">
            <p className="text-[11px] uppercase tracking-[0.25em] text-app-mint">Net Profit</p>
            <p className="text-sm font-semibold text-app-text">
              ${Number(overview?.totalProfit || 0).toLocaleString()}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="hidden rounded-2xl border border-white/10 bg-white/5 p-3 text-app-pink sm:block"
            aria-label="Toggle dark mode theme"
            title={themeMode === 'neon' ? 'Switch to midnight mode' : 'Switch to neon mode'}
          >
            <MoonStar size={18} />
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-app-text">{user?.name || 'Analyst'}</p>
              <p className="text-xs text-app-muted">
                {user?.workspace?.name || user?.company || 'NeuroCloud Team'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-app-glow to-app-pink text-app-base">
              <Sparkles size={18} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
