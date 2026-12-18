import React, { useState } from 'react';
import { Home, Upload } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useParkwise } from '../context/ParkwiseContext';
import { ReportType } from '../types/parkwise';
import { DemoBadge } from '../components/StatusIndicators';

export function ResidentPortal() {
  const { zones, reports, submitReport, userProfile, demoRole } = {
    ...useParkwise(),
    demoRole: useParkwise().isDemoUser,
  };

  const approvedOrAll = zones;
  const [zoneId, setZoneId] = useState(approvedOrAll[0]?.id || '');
  const [reportType, setReportType] = useState<ReportType>('ACCESS_BLOCKED');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const myUid = userProfile?.uid || (demoRole ? 'resident' : 'guest');
  const mySubmissions = reports.filter(
    (r) => r.userRole === 'resident' || r.userId === myUid
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetZone = zones.find((z) => z.id === zoneId) || zones[0];
    if (!targetZone) return;
    setSubmitting(true);
    const ok = await submitReport({
      zoneId: targetZone.id,
      zoneName: targetZone.name,
      reportType,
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
    <AppShell title="Resident Access & Feedback Portal">
      <div className="space-y-6">
        <div className="p-4 rounded-2xl bg-[#FFF1E5] border border-[#F47A20]/30 text-xs text-[#242424] flex items-start gap-3">
          <Home className="w-4 h-4 text-[#C95712] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Neighborhood Stewardship</p>
            <p className="text-stone-700 mt-0.5">
              Report blocked residential driveways, missing signage, or local access issues. Residents cannot independently create, approve, or remove legally approved parking zones—all zone decisions require Administrator review.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display text-lg text-[#242424]">Submit Local Issue</h2>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nearby Side-Lane Zone
              </label>
              <select
                value={zoneId || zones[0]?.id || ''}
                onChange={(e) => setZoneId(e.target.value)}
                disabled={zones.length === 0}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
              >
                {zones.length === 0 ? (
                  <option value="">No zones available</option>
                ) : (
                  zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} ({z.area})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Complaint / Issue Category
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="ACCESS_BLOCKED">Blocked Driveway / Access</option>
                <option value="RESIDENT_COMPLAINT">Residential Gate / Noise Complaint</option>
                <option value="MISSING_SIGNAGE">Missing or Damaged Signage</option>
                <option value="INCORRECT_INFO">Incorrect Lane Information</option>
                <option value="OTHER">Other Neighborhood Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Details (max 600 chars)
              </label>
              <textarea
                required
                rows={4}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe exact gate/lane location and obstruction details..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F47A20]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Optional Photo (JPEG/PNG/WebP, max 2 MB)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 cursor-pointer text-xs text-stone-600 hover:border-[#F47A20]">
                <Upload className="w-4 h-4 text-[#F47A20]" />
                <span className="truncate">{photoFile ? photoFile.name : 'Attach photo...'}</span>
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
              disabled={submitting || zones.length === 0}
              className="w-full py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Resident Report'}
            </button>
          </form>

          {/* Status of Own Submissions */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h2 className="font-display text-lg text-[#242424]">Submission Status</h2>
              <span className="text-xs text-stone-500 tabular-nums">{mySubmissions.length} records</span>
            </div>

            {mySubmissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                No resident complaints or access reports submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {mySubmissions.map((item) => (
                  <div key={item.id} className="p-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#C95712]">
                          {item.reportType.replace(/_/g, ' ')}
                        </span>
                        <span className="text-stone-400">·</span>
                        <span className="font-medium text-[#242424]">{item.zoneName}</span>
                        <DemoBadge isDemo={item.isDemo} />
                      </div>
                      <span className="font-mono font-semibold text-[#242424]">
                        {item.moderationStatus}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">{item.notes}</p>
                    {item.moderatorNotes && (
                      <p className="text-[11px] text-emerald-800 bg-emerald-50 rounded-lg px-2.5 py-1.5">
                        Admin Response: {item.moderatorNotes}
                      </p>
                    )}
                    <p className="text-[11px] text-stone-400 tabular-nums">
                      Submitted {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
