import { AnimatePresence, motion } from 'framer-motion';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import RealtimeBridge from './RealtimeBridge.jsx';
import Sidebar from './Sidebar.jsx';
import { useUI } from '../hooks/useUI.js';

export default function Layout() {
  const { sidebarOpen, setSidebarOpen } = useUI();

  return (
    <div className="app-shell min-h-screen">
      <div className="flex min-h-screen">
        <Sidebar />

        <AnimatePresence>
          {sidebarOpen ? (
            <motion.button
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            />
          ) : null}
        </AnimatePresence>

        <div className="relative flex min-h-screen flex-1 flex-col lg:pl-[280px]">
          <RealtimeBridge />
          <Navbar />
          <main className="flex-1 px-4 pb-6 pt-24 sm:px-6 lg:px-8 lg:pb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
}
