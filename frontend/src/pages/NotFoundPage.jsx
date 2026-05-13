import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-app-base px-6">
      <div className="glass-panel max-w-lg rounded-[32px] p-10 text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-app-pink">404 Signal Lost</p>
        <h1 className="mt-4 font-display text-4xl text-app-text">Page not found</h1>
        <p className="mt-4 text-app-muted">
          The route you requested does not exist in this dashboard environment.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 font-semibold text-app-base"
        >
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
