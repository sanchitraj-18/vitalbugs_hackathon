import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { ActiveSessionBanner } from '../components/ActiveSessionBanner';
import { useParkwise } from '../context/ParkwiseContext';
import { DemoBadge } from '../components/StatusIndicators';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { ParkingZone } from '../types/parkwise';

export function DriverHistoryPage() {
  const { sessions } = useParkwise();

  return (
    <AppShell title="Parking Session History">
      <div className="space-y-6">
        <ActiveSessionBanner />

        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
            <h2 className="font-display text-lg text-[#242424]">Recorded Parking Sessions</h2>
            <span className="text-xs text-stone-500 tabular-nums">{sessions.length} total</span>
          </div>

          {sessions.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No parking sessions recorded yet. Select &ldquo;I Parked Here&rdquo; on any approved zone to start tracking.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF9F4] text-stone-600 border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Zone</th>
                    <th className="py-3 px-4 font-semibold">Vehicle</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Started</th>
                    <th className="py-3 px-4 font-semibold">Ended</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-stone-50/60">
                      <td className="py-3 px-4 font-medium text-[#242424]">
                        <div className="flex items-center gap-2">
                          <span>{s.zoneName}</span>
                          <DemoBadge isDemo={s.isDemo} />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-stone-600 capitalize">
                        {s.vehicleType.replace('_', '-')}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold">
                        <span
                          className={
                            s.status === 'ACTIVE'
                              ? 'text-emerald-700'
                              : s.status === 'STALE'
                              ? 'text-amber-700'
                              : 'text-stone-500'
                          }
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-stone-600">
                        {new Date(s.startedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-stone-600">
                        {s.endedAt ? new Date(s.endedAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export function DriverReportsPage() {
  const { reports, zones } = useParkwise();
  const approvedZones = zones.filter((z) => z.approvalStatus === 'APPROVED');
  const [selectedZone, setSelectedZone] = useState<ParkingZone | null>(null);

  return (
    <AppShell title="My Parking Reports">
      <div className="space-y-6">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg text-[#242424]">Report an Issue on a Zone</h2>
            <p className="text-xs text-stone-600 mt-0.5">
              Help keep availability conservative by flagging blocked access, full lanes, or missing signage.
            </p>
          </div>
          {approvedZones.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedZone(approvedZones[0])}
              className="px-4 py-2.5 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
            >
              Submit New Report
            </button>
          )}
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200">
            <h3 className="font-display text-base text-[#242424]">Submitted Reports ({reports.length})</h3>
          </div>

          {reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No parking reports submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {reports.map((rep) => (
                <div key={rep.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#C95712]">
                        {rep.reportType.replace(/_/g, ' ')}
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="font-medium text-[#242424]">{rep.zoneName}</span>
                      <DemoBadge isDemo={rep.isDemo} />
                    </div>
                    {rep.notes && <p className="text-xs text-stone-600">{rep.notes}</p>}
                    {rep.moderatorNotes && (
                      <p className="text-[11px] text-stone-500">
                        Admin Note: {rep.moderatorNotes}
                      </p>
                    )}
                  </div>

                  <div className="text-xs sm:text-right shrink-0 space-y-1">
                    <p className="font-mono font-semibold text-[#242424]">{rep.moderationStatus}</p>
                    <p className="text-[11px] text-stone-500 tabular-nums">
                      {new Date(rep.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedZone && (
        <ReportIssueModal zone={selectedZone} onClose={() => setSelectedZone(null)} />
      )}
    </AppShell>
  );
}
