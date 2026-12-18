import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, LogOut as LeaveIcon } from 'lucide-react';
import { useParkwise } from '../context/ParkwiseContext';
import { t } from '../i18n/translations';

export function ActiveSessionBanner() {
  const {
    sessions,
    confirmStillParked,
    markSessionStale,
    endParkingSession,
    settings,
    language,
    productionMode,
  } = useParkwise();

  const activeSession = sessions.find((s) => s.status === 'ACTIVE' || s.status === 'STALE') || null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeSession) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  if (!activeSession) return null;

  const elapsedSec = Math.max(0, Math.floor((now - activeSession.startedAt) / 1000));
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const sinceConfirmMin = Math.floor((now - activeSession.lastConfirmedAt) / 60000);
  const needsReminder = activeSession.status === 'STALE' || sinceConfirmMin >= settings.staleMinutes;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
        activeSession.status === 'STALE'
          ? 'bg-amber-50 border-amber-300'
          : 'bg-[#FFF1E5] border-[#F47A20]/40'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C95712]">
            {activeSession.status === 'STALE' ? (
              <AlertCircle className="w-4 h-4 text-amber-700" />
            ) : (
              <Clock className="w-4 h-4 text-[#F47A20]" />
            )}
            <span>
              {activeSession.status === 'STALE'
                ? 'SESSION STALE — 30-Minute Reminder Unanswered'
                : 'Active Parking Session'}
            </span>
          </div>
          <p className="font-display text-lg text-[#242424]">{activeSession.zoneName}</p>
          <p className="text-xs text-stone-600">
            Vehicle: {activeSession.vehicleType === 'two_wheeler' ? 'Two-wheeler' : 'Car'} · Elapsed:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#242424]">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => confirmStillParked(activeSession.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {t(language, 'stillParked')}
          </button>
          <button
            type="button"
            onClick={() => endParkingSession(activeSession.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
          >
            <LeaveIcon className="w-4 h-4" />
            {t(language, 'iHaveLeft')}
          </button>
          {!productionMode && activeSession.status === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => markSessionStale(activeSession.id)}
              className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-[11px] font-medium text-amber-900 hover:bg-amber-50"
            >
              Simulate 30m Stale
            </button>
          )}
        </div>
      </div>

      {needsReminder && (
        <p className="text-xs text-amber-900 bg-white/80 rounded-xl px-3 py-2 border border-amber-200">
          30-minute check-in reminder: Please confirm whether you are still parked or have left. Stale sessions do not automatically release estimated capacity.
        </p>
      )}
    </div>
  );
}
