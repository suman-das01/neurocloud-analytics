import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Waves } from 'lucide-react';
import { useState } from 'react';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const { pushToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    password: ''
  });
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
      await register(form);
      pushToast({
        type: 'success',
        title: 'Account created',
        message: 'Your analytics cockpit is ready to launch.'
      });
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Registration failed',
        message: error.response?.data?.message || 'Unable to create your account.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your cloud ops account"
      subtitle="Provision your workspace and start tracking traffic, revenue, and AI-generated growth opportunities."
      aside={
        <div className="space-y-8">
          <p className="text-xs uppercase tracking-[0.4em] text-app-glow">Premium SaaS Experience</p>
          <h2 className="font-display text-5xl leading-tight text-app-text">
            Build the
            <span className="text-gradient"> control room</span>
            <br />
            your metrics deserve.
          </h2>
          <div className="space-y-4">
            {[
              { icon: Sparkles, text: 'AI assistant surfaces executive-ready summaries and action items.' },
              { icon: ShieldCheck, text: 'JWT-protected access keeps your dashboard secure from day one.' },
              { icon: Waves, text: 'Responsive glassmorphism interface built for desktop and mobile command flows.' }
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-4">
                <div className="rounded-2xl bg-app-glow/10 p-3 text-app-glow">
                  <Icon size={18} />
                </div>
                <p className="text-sm text-app-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          placeholder="Full name"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
        />
        <input
          type="text"
          name="company"
          value={form.company}
          onChange={handleChange}
          placeholder="Company name"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
        />
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
          placeholder="operator@neurocloud.ai"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
        />
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          required
          minLength={8}
          placeholder="Minimum 8 characters"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-gradient-to-r from-app-pink to-app-glow px-4 py-3 font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Provisioning...' : 'Create Workspace'}
        </button>
      </form>

      <p className="mt-6 text-sm text-app-muted">
        Already have access?{' '}
        <Link to="/login" className="font-semibold text-app-glow">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
