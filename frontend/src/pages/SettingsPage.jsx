import { Building2, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import GlassCard from '../components/GlassCard.jsx';
import StatCard from '../components/StatCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import { updateProfileRequest, updateWorkspaceRequest } from '../services/profileService.js';

export default function SettingsPage() {
  const { user, updateSessionUser } = useAuth();
  const { refreshDashboard } = useDashboard();
  const { pushToast } = useToast();
  const [profileForm, setProfileForm] = useState({
    name: '',
    company: '',
    avatarUrl: ''
  });
  const [workspaceForm, setWorkspaceForm] = useState({
    name: '',
    industry: '',
    description: '',
    timezone: '',
    currency: ''
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [workspaceSaving, setWorkspaceSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    setProfileForm({
      name: user.name || '',
      company: user.company || '',
      avatarUrl: user.avatarUrl || ''
    });

    setWorkspaceForm({
      name: user.workspace?.name || '',
      industry: user.workspace?.industry || 'SaaS',
      description: user.workspace?.description || '',
      timezone: user.workspace?.timezone || 'UTC',
      currency: user.workspace?.currency || 'USD'
    });
  }, [user]);

  const handleProfileChange = (event) => {
    setProfileForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleWorkspaceChange = (event) => {
    setWorkspaceForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileSaving(true);

    try {
      const response = await updateProfileRequest(profileForm);
      updateSessionUser(response.data.user);
      pushToast({
        type: 'success',
        title: 'Profile updated',
        message: 'Your operator profile has been saved successfully.'
      });
    } catch (requestError) {
      pushToast({
        type: 'error',
        title: 'Profile update failed',
        message: requestError.response?.data?.message || 'Unable to update your profile.'
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleWorkspaceSubmit = async (event) => {
    event.preventDefault();
    setWorkspaceSaving(true);

    try {
      const response = await updateWorkspaceRequest(workspaceForm);
      updateSessionUser(response.data.user);
      await refreshDashboard({ force: true });
      pushToast({
        type: 'success',
        title: 'Workspace updated',
        message: 'Workspace settings and dashboard labels are now in sync.'
      });
    } catch (requestError) {
      pushToast({
        type: 'error',
        title: 'Workspace update failed',
        message: requestError.response?.data?.message || 'Unable to update workspace settings.'
      });
    } finally {
      setWorkspaceSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Operator"
          value={user?.name || 'Analyst'}
          subtitle="Primary account identity"
          icon={UserRound}
          accent="cyan"
        />
        <StatCard
          title="Workspace"
          value={user?.workspace?.name || 'NeuroCloud'}
          subtitle={user?.workspace?.industry || 'SaaS'}
          icon={Building2}
          accent="pink"
        />
        <StatCard
          title="Access Role"
          value={user?.role || 'analyst'}
          subtitle="JWT-protected workspace access"
          icon={ShieldCheck}
          accent="mint"
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <GlassCard>
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.3em] text-app-glow">Profile Settings</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">Operator Identity</h2>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <input
              type="text"
              name="name"
              value={profileForm.name}
              onChange={handleProfileChange}
              required
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
              placeholder="Full name"
            />
            <input
              type="text"
              name="company"
              value={profileForm.company}
              onChange={handleProfileChange}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
              placeholder="Company"
            />
            <input
              type="url"
              name="avatarUrl"
              value={profileForm.avatarUrl}
              onChange={handleProfileChange}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-glow/40"
              placeholder="Avatar image URL"
            />
            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-2xl bg-gradient-to-r from-app-glow to-cyan-400 px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
            >
              {profileSaving ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </GlassCard>

        <GlassCard>
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.3em] text-app-pink">Workspace Settings</p>
            <h2 className="mt-2 font-display text-2xl text-app-text">SaaS Control Room</h2>
          </div>

          <form onSubmit={handleWorkspaceSubmit} className="space-y-4">
            <input
              type="text"
              name="name"
              value={workspaceForm.name}
              onChange={handleWorkspaceChange}
              required
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-pink/40"
              placeholder="Workspace name"
            />
            <div className="grid gap-4 md:grid-cols-2">
              <input
                type="text"
                name="industry"
                value={workspaceForm.industry}
                onChange={handleWorkspaceChange}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-pink/40"
                placeholder="Industry"
              />
              <input
                type="text"
                name="timezone"
                value={workspaceForm.timezone}
                onChange={handleWorkspaceChange}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-pink/40"
                placeholder="Timezone"
              />
            </div>
            <textarea
              name="description"
              value={workspaceForm.description}
              onChange={handleWorkspaceChange}
              rows={4}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-app-text outline-none transition focus:border-app-pink/40"
              placeholder="Workspace description"
            />
            <input
              type="text"
              name="currency"
              value={workspaceForm.currency}
              onChange={handleWorkspaceChange}
              maxLength={3}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 uppercase text-app-text outline-none transition focus:border-app-pink/40"
              placeholder="USD"
            />
            <button
              type="submit"
              disabled={workspaceSaving}
              className="rounded-2xl bg-gradient-to-r from-app-pink to-app-glow px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
            >
              {workspaceSaving ? 'Synchronizing...' : 'Save workspace'}
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
