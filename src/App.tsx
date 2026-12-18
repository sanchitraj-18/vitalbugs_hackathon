import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ParkwiseProvider, useParkwise } from './context/ParkwiseContext';
import { NagpurOrangeLoader } from './components/NagpurOrangeLoader';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPages';
import { DriverDashboard } from './pages/DriverDashboard';
import { DriverHistoryPage, DriverReportsPage } from './pages/DriverHistoryReports';
import { ResidentPortal } from './pages/ResidentPortal';
import { MerchantPortal } from './pages/MerchantPortal';
import { VerifierPortal } from './pages/VerifierPortal';
import { AdminDashboard } from './pages/AdminDashboard';
import { PublicZonePage } from './pages/PublicZonePage';
import { ProfilePage, SettingsPage } from './pages/ProfileSettingsPages';
import { UserRole } from './types/parkwise';

function RoleGate({
  allowed,
  children,
}: {
  allowed: UserRole[];
  children: React.ReactNode;
}) {
  const { effectiveRole, authReady, isDemoUser } = useParkwise();
  if (!authReady) return null;

  // Guests exploring Demo Mode can open Resident/Merchant/Driver previews;
  // Verifier & Admin portals require Verifier/Admin role (real or Demo Sandbox).
  if (allowed.includes(effectiveRole)) {
    return <>{children}</>;
  }
  if (
    effectiveRole === 'guest' &&
    !isDemoUser &&
    (allowed.includes('resident') || allowed.includes('merchant'))
  ) {
    return <>{children}</>;
  }
  return <Navigate to="/login" replace />;
}

function AppRouter() {
  const { authReady } = useParkwise();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setMinDelayDone(true), 1000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const showLoader = !authReady || !minDelayDone;

  return (
    <>
      <NagpurOrangeLoader visible={showLoader} />
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/driver" element={<DriverDashboard defaultView="list" quotaExceeded={quotaExceeded} />} />
        <Route path="/driver/map" element={<DriverDashboard defaultView="map" quotaExceeded={quotaExceeded} />} />
        <Route path="/driver/history" element={<DriverHistoryPage />} />
        <Route path="/driver/reports" element={<DriverReportsPage />} />
        <Route
          path="/resident"
          element={
            <RoleGate allowed={['resident', 'admin', 'super_admin']}>
              <ResidentPortal />
            </RoleGate>
          }
        />
        <Route
          path="/merchant"
          element={
            <RoleGate allowed={['merchant', 'admin', 'super_admin']}>
              <MerchantPortal />
            </RoleGate>
          }
        />
        <Route
          path="/verifier"
          element={
            <RoleGate allowed={['verifier', 'admin', 'super_admin']}>
              <VerifierPortal />
            </RoleGate>
          }
        />
        <Route
          path="/admin"
          element={
            <RoleGate allowed={['admin', 'super_admin']}>
              <AdminDashboard section="overview" />
            </RoleGate>
          }
        />
        <Route
          path="/admin/zones"
          element={
            <RoleGate allowed={['admin', 'super_admin']}>
              <AdminDashboard section="zones" />
            </RoleGate>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RoleGate allowed={['admin', 'super_admin']}>
              <AdminDashboard section="reports" />
            </RoleGate>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RoleGate allowed={['admin', 'super_admin']}>
              <AdminDashboard section="users" />
            </RoleGate>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <RoleGate allowed={['admin', 'super_admin']}>
              <AdminDashboard section="analytics" />
            </RoleGate>
          }
        />
        <Route path="/zone/:id" element={<PublicZonePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ParkwiseProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </ParkwiseProvider>
    </ErrorBoundary>
  );
}
