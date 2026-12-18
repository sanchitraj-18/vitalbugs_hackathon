import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  Compass,
  FileWarning,
  Globe,
  History,
  Home,
  LogOut,
  Map as MapIcon,
  Settings,
  Shield,
  Store,
  User,
  Users,
} from 'lucide-react';
import { useParkwise } from '../context/ParkwiseContext';
import { LANGUAGE_LABELS, t } from '../i18n/translations';
import { LanguageCode } from '../types/parkwise';

export function ParkwiseLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg
        width={size === 'sm' ? 24 : 28}
        height={size === 'sm' ? 24 : 28}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="4" width="28" height="26" rx="8" fill="#F47A20" />
        <path
          d="M17 4C20 1 24 2 23 5.5C20.5 6.5 18 6 17 4Z"
          fill="#2E8B57"
        />
        <path
          d="M12.5 23V11H17.2C19.8 11 21.5 12.6 21.5 15C21.5 17.4 19.8 19 17.2 19H15.2V23H12.5ZM15.2 16.7H17C18.2 16.7 18.9 16 18.9 15C18.9 14 18.2 13.3 17 13.3H15.2V16.7Z"
          fill="#FFFFFF"
        />
      </svg>
      <span className="font-display text-lg tracking-tight text-[#242424]">PARKWISE</span>
    </span>
  );
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const {
    effectiveRole,
    userProfile,
    isDemoUser,
    productionMode,
    toggleProductionMode,
    language,
    setLanguage,
    logout,
    actionBanner,
    clearActionBanner,
  } = useParkwise();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems: NavItem[] = React.useMemo(() => {
    const base: NavItem[] = [
      { to: '/driver', label: t(language, 'driverHome'), icon: Compass },
      { to: '/driver/map', label: t(language, 'driverMap'), icon: MapIcon },
      { to: '/driver/history', label: t(language, 'driverHistory'), icon: History },
      { to: '/driver/reports', label: t(language, 'driverReports'), icon: FileWarning },
    ];

    if (effectiveRole === 'resident') {
      base.push({ to: '/resident', label: t(language, 'residentPortal'), icon: Home });
    }
    if (effectiveRole === 'merchant') {
      base.push({ to: '/merchant', label: t(language, 'merchantPortal'), icon: Store });
    }
    if (effectiveRole === 'verifier') {
      base.push({ to: '/verifier', label: t(language, 'verifierPortal'), icon: ClipboardCheck });
    }
    if (effectiveRole === 'admin' || effectiveRole === 'super_admin') {
      base.push(
        { to: '/admin', label: t(language, 'adminPortal'), icon: Shield },
        { to: '/admin/zones', label: 'Zones', icon: Building2 },
        { to: '/admin/reports', label: 'Moderation', icon: FileWarning },
        { to: '/admin/users', label: 'Users & Roles', icon: Users },
        { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/verifier', label: t(language, 'verifierPortal'), icon: ClipboardCheck }
      );
    }
    if (effectiveRole === 'guest') {
      base.push(
        { to: '/resident', label: t(language, 'residentPortal'), icon: Home },
        { to: '/merchant', label: t(language, 'merchantPortal'), icon: Store }
      );
    }
    return base;
  }, [effectiveRole, language]);

  const mobileTabs = navItems.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FFF9F4] text-[#242424] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-stone-200 z-30">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <Link to="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47A20] rounded-lg">
            <ParkwiseLogo />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/driver' || item.to === '/admin'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FFF1E5] text-[#C95712]'
                      : 'text-stone-600 hover:bg-stone-50 hover:text-[#242424]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-4 mt-4 border-t border-stone-200 space-y-1">
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-[#FFF1E5] text-[#C95712]' : 'text-stone-600 hover:bg-stone-50'
                }`
              }
            >
              <User className="w-4 h-4 shrink-0" />
              <span>{t(language, 'profile')}</span>
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-[#FFF1E5] text-[#C95712]' : 'text-stone-600 hover:bg-stone-50'
                }`
              }
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>{t(language, 'settings')}</span>
            </NavLink>
          </div>
        </nav>

        {/* Environment & Account Footer */}
        <div className="p-4 border-t border-stone-200 space-y-3 bg-[#FFF9F4]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-stone-700">
              {productionMode ? 'Production' : 'Demo Mode'}
            </span>
            <button
              type="button"
              onClick={() => toggleProductionMode(!productionMode)}
              className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-[11px] font-medium hover:bg-stone-50"
            >
              Switch to {productionMode ? 'Demo' : 'Prod'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-semibold truncate text-[#242424]">
                {userProfile?.displayName || (isDemoUser ? 'Demo Explorer' : 'Guest Visitor')}
              </p>
              <p className="text-[11px] text-stone-500 capitalize">
                {effectiveRole.replace('_', ' ')} {isDemoUser ? '[DEMO]' : ''}
              </p>
            </div>
            {userProfile || isDemoUser ? (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="p-2 rounded-lg text-stone-500 hover:text-rose-700 hover:bg-white"
                title={t(language, 'navLogout')}
                aria-label={t(language, 'navLogout')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <Link
                to="/login"
                className="px-2.5 py-1 rounded-lg bg-[#F47A20] text-white text-xs font-medium hover:bg-[#C95712]"
              >
                {t(language, 'navLogin')}
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Context Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-stone-200 px-4 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="lg:hidden">
              <ParkwiseLogo size="sm" />
            </Link>
            <h1 className="font-display text-base lg:text-lg text-[#242424] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-[11px] font-mono text-stone-500">
              {productionMode ? 'LIVE DB' : 'DEMO DATA'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs text-stone-700">
              <Globe className="w-3.5 h-3.5 text-[#F47A20]" />
              <select
                aria-label="Language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </label>
            <Link
              to="/settings"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            role="status"
            className={`px-4 lg:px-8 py-2.5 text-xs md:text-sm flex items-center justify-between gap-4 border-b ${
              actionBanner.type === 'error'
                ? 'bg-rose-50 text-rose-900 border-rose-200'
                : actionBanner.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-[#FFF1E5] text-[#242424] border-[#F47A20]/30'
            }`}
          >
            <span>{actionBanner.message}</span>
            <button
              type="button"
              onClick={clearActionBanner}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation (keeps combined sticky height <= 15%) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 h-16 px-2 grid grid-cols-5 items-center"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.to ||
            (item.to !== '/driver' && location.pathname.startsWith(item.to));
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`min-h-[44px] flex flex-col items-center justify-center rounded-lg px-1 ${
                active ? 'text-[#C95712]' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
                {item.label}
              </span>
            </Link>
          );
        })}
        <Link
          to={
            effectiveRole === 'admin' || effectiveRole === 'super_admin'
              ? '/admin'
              : effectiveRole === 'verifier'
              ? '/verifier'
              : effectiveRole === 'merchant'
              ? '/merchant'
              : effectiveRole === 'resident'
              ? '/resident'
              : '/profile'
          }
          className={`min-h-[44px] flex flex-col items-center justify-center rounded-lg px-1 ${
            location.pathname.startsWith('/admin') ||
            location.pathname === '/verifier' ||
            location.pathname === '/merchant' ||
            location.pathname === '/resident' ||
            location.pathname === '/profile'
              ? 'text-[#C95712]'
              : 'text-stone-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
            {effectiveRole === 'guest' ? 'Account' : 'Portal'}
          </span>
        </Link>
      </nav>
    </div>
  );
}
