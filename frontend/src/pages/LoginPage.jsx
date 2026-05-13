import { Link } from 'react-router-dom';
import { LockKeyhole, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';

export default function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await login(form);
      pushToast({
        type: 'success',
        title: 'Access granted',
        message: 'Welcome back to the dashboard command deck.'
      });
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Login failed',
        message: error.response?.data?.message || 'Unable to authenticate with the backend.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to your command deck"
      subtitle="Enter your secure credentials to access real-time telemetry, revenue intelligence, and AI strategy signals."
      aside={
        <div className="space-y-8">
          <p className="text-xs uppercase tracking-[0.4em] text-app-glow">Cyber Intelligence Suite</p>
          <h2 className="font-display text-5xl leading-tight text-app-text">
            See every signal.
            <span className="text-gradient"> Act before competitors do.</span>
          </h2>
          <p className="max-w-lg text-lg text-app-muted">
            Futuristic dashboards, predictive insights, and a high-trust data cockpit for fast-moving SaaS teams.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Sparkles, label: 'AI Summaries' },
              { icon: Zap, label: 'Real-time Monitoring' },
              { icon: LockKeyhole, label: 'Secure Access' }
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                <Icon className="text-app-glow" size={20} />
                <p className="mt-4 text-sm font-semibold text-app-text">{label}</p>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm text-app-muted">Email</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
            placeholder="operator@neurocloud.ai"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm text-app-muted">Password</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
            placeholder="Enter your password"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-gradient-to-r from-app-glow to-cyan-400 px-4 py-3 font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Authenticating...' : 'Launch Dashboard'}
        </button>
      </form>

      <p className="mt-6 text-sm text-app-muted">
        New to the platform?{' '}
        <Link to="/register" className="font-semibold text-app-glow">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
