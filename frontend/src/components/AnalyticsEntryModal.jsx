import { AnimatePresence, motion } from 'framer-motion';
import { CalendarRange, RadioTower, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const createInitialForm = () => {
  const today = new Date().toISOString().slice(0, 10);

  return {
    visitors: '',
    revenue: '',
    conversions: '',
    activeUsers: '',
    trafficSource: '',
    campaignName: '',
    growthPercentage: '',
    dateRangeStart: today,
    dateRangeEnd: today
  };
};

export default function AnalyticsEntryModal({
  open,
  onClose,
  onSubmit,
  submitting,
  workspaceName
}) {
  const [form, setForm] = useState(createInitialForm);

  useEffect(() => {
    if (open) {
      setForm(createInitialForm());
    }
  }, [open]);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    await onSubmit({
      ...form,
      visitors: Number(form.visitors || 0),
      revenue: Number(form.revenue || 0),
      conversions: Number(form.conversions || 0),
      activeUsers: Number(form.activeUsers || 0),
      growthPercentage: Number(form.growthPercentage || 0)
    });

    onClose();
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#02040b]/80 px-4 py-8 backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.25 }}
            className="glass-panel w-full max-w-4xl rounded-[32px] border border-white/10 p-5 shadow-glass sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-app-glow">Workspace Entry</p>
                <h2 className="mt-2 font-display text-3xl text-app-text">
                  Add Live Analytics Signal
                </h2>
                <p className="mt-3 max-w-2xl text-sm text-app-muted">
                  Feed real campaign metrics into {workspaceName || 'your workspace'} without
                  changing the current dashboard structure.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-white/10 bg-white/5 p-3 text-app-text transition hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Visitors</span>
                  <input
                    type="number"
                    min="0"
                    name="visitors"
                    value={form.visitors}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
                    placeholder="24500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Revenue</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="revenue"
                    value={form.revenue}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-pink/40"
                    placeholder="14800"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Conversions</span>
                  <input
                    type="number"
                    min="0"
                    name="conversions"
                    value={form.conversions}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
                    placeholder="820"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Active Users</span>
                  <input
                    type="number"
                    min="0"
                    name="activeUsers"
                    value={form.activeUsers}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-mint/40"
                    placeholder="5100"
                  />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <label className="block xl:col-span-2">
                  <span className="mb-2 block text-sm text-app-muted">Traffic Source</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <RadioTower size={16} className="text-app-glow" />
                    <input
                      type="text"
                      name="trafficSource"
                      value={form.trafficSource}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted"
                      placeholder="Organic Search"
                    />
                  </div>
                </label>

                <label className="block xl:col-span-2">
                  <span className="mb-2 block text-sm text-app-muted">Campaign Name</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <Sparkles size={16} className="text-app-pink" />
                    <input
                      type="text"
                      name="campaignName"
                      value={form.campaignName}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted"
                      placeholder="Spring Expansion Matrix"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Growth %</span>
                  <input
                    type="number"
                    step="0.01"
                    name="growthPercentage"
                    value={form.growthPercentage}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-mint/40"
                    placeholder="12.4"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Date Range Start</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <CalendarRange size={16} className="text-app-mint" />
                    <input
                      type="date"
                      name="dateRangeStart"
                      value={form.dateRangeStart}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent text-app-text outline-none"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm text-app-muted">Date Range End</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <CalendarRange size={16} className="text-app-mint" />
                    <input
                      type="date"
                      name="dateRangeEnd"
                      value={form.dateRangeEnd}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent text-app-text outline-none"
                    />
                  </div>
                </label>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-app-text transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? 'Streaming signal...' : 'Create analytics entry'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
