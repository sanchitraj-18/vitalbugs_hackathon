import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useParkwise } from '../context/ParkwiseContext';
import { INDIAN_CAR_MODELS } from '../data/carModels';
import { LANGUAGE_LABELS } from '../i18n/translations';
import { LanguageCode, VehicleType } from '../types/parkwise';

export function ProfilePage() {
  const {
    userProfile,
    effectiveRole,
    isDemoUser,
    language,
    vehicleType,
    selectedCarModelId,
    updateMyProfile,
  } = useParkwise();
  const [displayName, setDisplayName] = useState(userProfile?.displayName || 'PARKWISE Explorer');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [prefLang, setPrefLang] = useState<LanguageCode>(language);
  const [prefVehicle, setPrefVehicle] = useState<VehicleType>(vehicleType);
  const [prefCarModelId, setPrefCarModelId] = useState<string>(selectedCarModelId);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateMyProfile({
      displayName,
      phone,
      preferredLanguage: prefLang,
      vehicleType: prefVehicle,
      carModelId: prefCarModelId,
    });
    setSaving(false);
  };

  return (
    <AppShell title="Profile">
      <div className="max-w-xl bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-100">
          <div>
            <h2 className="font-display text-xl text-[#242424]">Account Profile</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Role: <span className="font-semibold capitalize">{effectiveRole.replace('_', ' ')}</span>
              {isDemoUser ? ' [DEMO]' : ''}
            </p>
          </div>
          {!userProfile && (
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
            >
              Sign In with Google
            </Link>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Display Name
            </label>
            <input
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {userProfile && (
            <>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Email (Private)
                </label>
                <input
                  disabled
                  value={userProfile.email || ''}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Phone Number (Private)
                </label>
                <input
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Preferred Language
              </label>
              <select
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as LanguageCode)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Default Vehicle
              </label>
              <select
                value={prefVehicle}
                onChange={(e) => setPrefVehicle(e.target.value as VehicleType)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="car">Car</option>
                <option value="two_wheeler">Two-wheeler</option>
              </select>
            </div>
          </div>

          {prefVehicle === 'car' && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Default Car Model (for 100% Side-Lane Fit Guarantee)
              </label>
              <select
                value={prefCarModelId}
                onChange={(e) => setPrefCarModelId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
              >
                {INDIAN_CAR_MODELS.map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.brand} {car.model} ({car.category}) · {car.lengthMm} × {car.widthMm} mm
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}

export function SettingsPage() {
  const {
    language,
    setLanguage,
    reducedMotion,
    setReducedMotion,
    productionMode,
    toggleProductionMode,
    firebaseConnected,
  } = useParkwise();

  const hasMapsKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  return (
    <AppShell title="Settings">
      <div className="max-w-xl space-y-5">
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg text-[#242424]">Display &amp; Accessibility</h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#242424]">Interface Language</p>
              <p className="text-xs text-stone-500">English, Hindi (हिन्दी), or Marathi (मराठी)</p>
            </div>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between gap-4 pt-3 border-t border-stone-100 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#242424]">Reduced Motion</p>
              <p className="text-xs text-stone-500">
                Disables bouncing Nagpur orange loader and transition animations
              </p>
            </div>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="w-4 h-4 accent-[#F47A20]"
            />
          </label>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg text-[#242424]">Environment &amp; Data Source</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#242424]">
                {productionMode ? 'Production Mode' : 'Demo Preview Mode [DEMO]'}
              </p>
              <p className="text-xs text-stone-500">
                {productionMode
                  ? 'Displays only verified parking zones entered by authorized Administrators.'
                  : 'Displays clearly labeled Nagpur sample zones alongside live records.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleProductionMode(!productionMode)}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold hover:bg-stone-50 whitespace-nowrap"
            >
              Switch to {productionMode ? 'Demo' : 'Production'}
            </button>
          </div>

          <div className="pt-3 border-t border-stone-100 text-xs text-stone-600 space-y-1">
            <p>Firestore Connectivity: {firebaseConnected ? 'Connected' : 'Checking / Offline'}</p>
            <p>
              Google Maps Platform: {hasMapsKey ? 'Configured (with Nagpur Street Diagram fallback)' : 'Using Interactive Nagpur Street Diagram fallback'}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
