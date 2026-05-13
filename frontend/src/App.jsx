import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import { useAuth } from './hooks/useAuth.js';

const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const RevenuePage = lazy(() => import('./pages/RevenuePage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const WebsitesPage = lazy(() => import('./pages/WebsitesPage.jsx'));

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-app-base px-4">
      <div className="glass-panel rounded-[28px] px-8 py-6 text-app-text">
        Loading dashboard module...
      </div>
    </div>
  );
}

function App() {
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
          />
          <Route
            path="/register"
            element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />}
          />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="revenue" element={<RevenuePage />} />
            <Route path="websites" element={<WebsitesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="assistant" element={<AssistantPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      <ToastContainer />
    </>
  );
}

export default App;
