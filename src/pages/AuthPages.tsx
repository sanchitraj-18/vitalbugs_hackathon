import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, UserCheck } from 'lucide-react';
import { useParkwise } from '../context/ParkwiseContext';
import { ParkwiseLogo } from '../components/AppShell';
import { UserRole } from '../types/parkwise';

const DEMO_ROLES: { role: UserRole; label: string; desc: string; path: string }[] = [
  { role: 'driver', label: 'Driver [DEMO]', desc: 'Search lanes, start/end sessions, submit reports', path: '/driver' },
  { role: 'resident', label: 'Resident [DEMO]', desc: 'Report blocked access or local complaints', path: '/resident' },
  { role: 'merchant', label: 'Merchant [DEMO]', desc: 'Manage shop profile, delivery windows & offers', path: '/merchant' },
  { role: 'verifier', label: 'Field Verifier [DEMO]', desc: 'Submit lane surveys, capacity & signage logs', path: '/verifier' },
  { role: 'admin', label: 'Administrator [DEMO]', desc: 'Approve zones, moderate reports, view audit log', path: '/admin' },
  { role: 'super_admin', label: 'Super Admin [DEMO]', desc: 'System settings, permissions & full governance', path: '/admin' },
];

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, enterDemoRole, userProfile, effectiveRole, isDemoUser } = useParkwise();
  const navigate = useNavigate();
  const [selectedSignupRole, setSelectedSignupRole] = useState<'driver' | 'resident' | 'merchant'>('driver');
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const redirectForRole = (role: UserRole) => {
    if (role === 'admin' || role === 'super_admin') return '/admin';
    if (role === 'verifier') return '/verifier';
    if (role === 'merchant') return '/merchant';
    if (role === 'resident') return '/resident';
    return '/driver';
  };

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    await signInWithGoogle(selectedSignupRole);
    setLoadingGoogle(false);
    navigate(redirectForRole(selectedSignupRole));
  };

  return (
    <div className="min-h-screen bg-[#FFF9F4] text-[#242424] flex flex-col">
      <header className="px-4 sm:px-8 h-16 flex items-center justify-between border-b border-stone-200 bg-white">
        <Link to="/">
          <ParkwiseLogo />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#C95712]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Real Firebase Google Sign-In */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="font-display text-2xl text-[#242424]">
              {mode === 'login' ? 'Sign in to PARKWISE' : 'Create PARKWISE Account'}
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              Sign in securely with Google to persist parking sessions, reports, and role-verified workflows in Firestore.
            </p>
          </div>

          {userProfile ? (
            <div className="p-4 rounded-xl bg-[#FFF1E5] border border-[#F47A20]/30 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#C95712]">
                <UserCheck className="w-4 h-4" />
                Signed in as {userProfile.displayName}
              </div>
              <p className="text-xs text-stone-700">
                Active Role: <span className="font-semibold capitalize">{userProfile.role.replace('_', ' ')}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate(redirectForRole(userProfile.role))}
                className="w-full py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712]"
              >
                Continue to Dashboard
              </button>
            </div>
          ) : (
            <>
              {mode === 'register' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-stone-700">
                    Select Account Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['driver', 'resident', 'merchant'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSelectedSignupRole(r)}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                          selectedSignupRole === r
                            ? 'bg-[#FFF1E5] border-[#F47A20] text-[#C95712]'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Field Verifier and Administrator roles are assigned strictly by authorized Administrators.
                  </p>
                </div>
              )}

              <button
                type="button"
                disabled={loadingGoogle}
                onClick={handleGoogle}
                className="w-full py-3 px-4 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50 transition-colors"
              >
                {loadingGoogle ? 'Connecting...' : 'Continue with Google'}
              </button>

              <div className="text-xs text-stone-600 flex items-center justify-between pt-2 border-t border-stone-100">
                <span>
                  {mode === 'login' ? 'New to PARKWISE?' : 'Already have an account?'}
                </span>
                <Link
                  to={mode === 'login' ? '/register' : '/login'}
                  className="font-semibold text-[#C95712] hover:underline"
                >
                  {mode === 'login' ? 'Register here' : 'Sign in'}
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Clearly Labeled Demo Sandbox Explorer */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg text-[#242424]">Demo Role Sandbox</h2>
            <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 font-mono text-[10px] font-semibold">
              [DEMO]
            </span>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            Explore role-specific workflows using illustrative Nagpur sample data. Demo actions stay isolated from live Production Firestore records.
          </p>

          {isDemoUser && (
            <div className="p-3 rounded-xl bg-[#FFF9F4] border border-stone-200 text-xs text-stone-700">
              Currently previewing as <span className="font-semibold">{effectiveRole.replace('_', ' ')}</span> [DEMO].
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_ROLES.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => {
                  enterDemoRole(item.role);
                  navigate(item.path);
                }}
                className="p-3 rounded-xl border border-stone-200 text-left hover:border-[#F47A20] hover:bg-[#FFF9F4] transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#242424]">
                  <Shield className="w-3.5 h-3.5 text-[#F47A20]" />
                  {item.label}
                </div>
                <p className="text-[11px] text-stone-500 mt-1">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
