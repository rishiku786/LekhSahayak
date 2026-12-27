import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { I18nextProvider } from 'react-i18next';
import i18n from './utils/i18n';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Preloader from './components/animations/Preloader';
import ScrollProgress from './components/animations/ScrollProgress';
import PageTransition from './components/animations/PageTransition';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const CitizenLanding = lazy(() => import('./pages/CitizenLanding'));
const TrackComplaint = lazy(() => import('./pages/TrackComplaint'));
const ComplaintDetail = lazy(() => import('./pages/ComplaintDetail'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const DepartmentView = lazy(() => import('./pages/DepartmentView'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));

function RouteLoader() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-[#FFFCF5] px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="w-8 h-8 rounded-full border-2 border-[#2457E6] border-t-transparent animate-spin" />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#58677C]">
          Loading workspace…
        </p>
      </div>
    </div>
  );
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <RouteLoader />;
  if (user) {
    if (['super_admin', 'department_head', 'officer'].includes(user.role)) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/complaint-form" replace />;
  }
  return children;
}

function AppShell() {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFCF5] text-[#102443]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Preloader />
      {isLanding && <ScrollProgress />}
      <Navbar />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteLoader />}>
          <PageTransition key={location.pathname}>
            <Routes location={location}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/track" element={<TrackComplaint />} />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/complaint/:trackingId" element={<ComplaintDetail />} />
              <Route
                path="/complaint-form"
                element={
                  <ProtectedRoute>
                    <CitizenLanding />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['super_admin', 'department_head', 'officer']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/department/:slug"
                element={
                  <ProtectedRoute roles={['super_admin', 'department_head', 'officer']}>
                    <DepartmentView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute roles={['super_admin', 'department_head']}>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </PageTransition>
        </Suspense>
      </main>
    </div>
  );
}

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        <Router>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#FFFFFF',
                color: '#102443',
                border: '1px solid #D2DAE6',
                boxShadow: '0 12px 30px rgba(16, 36, 67, 0.08)',
                borderRadius: '14px',
                fontSize: '14px',
              },
              success: { iconTheme: { primary: '#16805B', secondary: '#FFFFFF' } },
              error: { iconTheme: { primary: '#C63737', secondary: '#FFFFFF' } },
            }}
          />
          <AppShell />
        </Router>
      </AuthProvider>
    </I18nextProvider>
  );
}

export default App;
