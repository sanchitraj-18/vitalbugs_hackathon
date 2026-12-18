import React, { useState } from 'react';
import { ClipboardCheck, ShieldAlert, Upload } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useParkwise } from '../context/ParkwiseContext';
import { ApprovalIndicator, DemoBadge } from '../components/StatusIndicators';

export function VerifierPortal() {
  const { zones, verifications, submitFieldVerification, effectiveRole } = useParkwise();

  const canVerify =
    effectiveRole === 'verifier' || effectiveRole === 'admin' || effectiveRole === 'super_admin';

  const [zoneId, setZoneId] = useState(zones[0]?.id || '');
  const selectedZone = zones.find((z) => z.id === zoneId) || zones[0] || null;

  const [observedCapacity, setObservedCapacity] = useState<number>(
    selectedZone?.approvedCapacity || 20
  );
  const [observedAvailable, setObservedAvailable] = useState<number>(8);
  const [entranceNotes, setEntranceNotes] = useState('');
  const [signagePresent, setSignagePresent] = useState(true);
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleZoneChange = (id: string) => {
    setZoneId(id);
    const z = zones.find((item) => item.id === id);
    if (z) {
      setObservedCapacity(z.approvedCapacity);
      setEntranceNotes(z.entranceInstructions);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone) return;
    setSubmitting(true);
    const ok = await submitFieldVerification({
      zoneId: selectedZone.id,
      zoneName: selectedZone.name,
      observedCapacity,
      observedAvailable,
      entranceNotes: entranceNotes || selectedZone.entranceInstructions,
      signagePresent,
      notes,
      photoFile,
    });
    setSubmitting(false);
    if (ok) {
      setNotes('');
      setPhotoFile(null);
    }
  };

  return (
    <AppShell title="Field Verifier Survey Console">
      {!canVerify ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="font-display text-xl text-[#242424]">Verifier Access Required</h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Only assigned Field Verifiers or Administrators can submit field surveys and capacity observations.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#FFF1E5] border border-[#F47A20]/30 text-xs text-[#242424] flex items-start gap-3">
            <ClipboardCheck className="w-4 h-4 text-[#C95712] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Evidence Collection Only — No Legal Approval Authority</p>
              <p className="text-stone-700 mt-0.5">
                Field verifiers record observed bay counts, entrance landmarks, signage checks, and survey photos. Legal approval status remains exclusively controlled by Administrators.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
            >
              <h2 className="font-display text-lg text-[#242424]">Log Field Observation</h2>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Target Parking Zone
                </label>
                <select
                  value={selectedZone?.id || ''}
                  onChange={(e) => handleZoneChange(e.target.value)}
                  disabled={zones.length === 0}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {zones.length === 0 ? (
                    <option value="">No zones in database</option>
                  ) : (
                    zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} [{z.approvalStatus}]
                      </option>
                    ))
                  )}
                </select>
                {selectedZone && (
                  <div className="mt-2 flex items-center gap-2">
                    <ApprovalIndicator status={selectedZone.approvalStatus} />
                    <DemoBadge isDemo={selectedZone.isDemo} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Observed Capacity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={observedCapacity}
                    onChange={(e) => setObservedCapacity(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Observed Free Spaces
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={observedCapacity}
                    required
                    value={observedAvailable}
                    onChange={(e) => setObservedAvailable(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Entrance Instructions &amp; Lane Notes
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={entranceNotes}
                  onChange={(e) => setEntranceNotes(e.target.value)}
                  placeholder="Turn-in landmarks, road paint condition, width notes..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={signagePresent}
                  onChange={(e) => setSignagePresent(e.target.checked)}
                  className="w-4 h-4 accent-[#F47A20]"
                />
                Official municipal signage &amp; bay markings visible on site
              </label>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Field Notes
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Occupancy observations, obstructions, pedestrian clearance..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Survey Photo (optional, max 2 MB)
                </label>
                <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 cursor-pointer text-xs text-stone-600 hover:border-[#F47A20]">
                  <Upload className="w-4 h-4 text-[#F47A20]" />
                  <span className="truncate">{photoFile ? photoFile.name : 'Upload photo...'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedZone}
                className="w-full py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50"
              >
                {submitting ? 'Saving Survey...' : 'Submit Survey Evidence'}
              </button>
            </form>

            {/* Verification History */}
            <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
                <h2 className="font-display text-lg text-[#242424]">Verification History</h2>
                <span className="text-xs text-stone-500 tabular-nums">
                  {verifications.length} entries
                </span>
              </div>
              {verifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-stone-500">
                  No field verifications logged yet.
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {verifications.map((v) => (
                    <div key={v.id} className="p-4 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[#242424]">
                          <span>{v.zoneName}</span>
                          <DemoBadge isDemo={v.isDemo} />
                        </div>
                        <span className="font-mono font-semibold text-[#C95712] tabular-nums">
                          {v.observedAvailable} / {v.observedCapacity} free
                        </span>
                      </div>
                      <p className="text-stone-600">{v.notes || v.entranceNotes}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500">
                        <span>By {v.verifierName}</span>
                        <span>·</span>
                        <span>Signage: {v.signagePresent ? 'Verified' : 'Missing'}</span>
                        <span>·</span>
                        <span className="tabular-nums">{new Date(v.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
