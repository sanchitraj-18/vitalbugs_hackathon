import React, { useState } from 'react';
import { AlertTriangle, Upload, X } from 'lucide-react';
import { ParkingZone, ReportType } from '../types/parkwise';
import { useParkwise } from '../context/ParkwiseContext';

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: 'SPACE_OCCUPIED', label: 'Space Occupied (Zone Full)' },
  { value: 'ACCESS_BLOCKED', label: 'Access Blocked' },
  { value: 'COULD_NOT_ENTER', label: 'Could Not Enter' },
  { value: 'INCORRECT_INFO', label: 'Incorrect Information' },
  { value: 'MISSING_SIGNAGE', label: 'Missing Signage' },
  { value: 'OTHER', label: 'Other Issue' },
];

export function ReportIssueModal({
  zone,
  onClose,
}: {
  zone: ParkingZone;
  onClose: () => void;
}) {
  const { submitReport } = useParkwise();
  const [reportType, setReportType] = useState<ReportType>('SPACE_OCCUPIED');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await submitReport({
      zoneId: zone.id,
      zoneName: zone.name,
      reportType,
      notes,
      photoFile,
    });
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Report parking issue"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 bg-[#FFF9F4]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#F47A20]" />
            <h3 className="font-display text-lg text-[#242424]">Report an Issue</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-stone-600">
            Reporting for <span className="font-semibold text-[#242424]">{zone.name}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Issue Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F47A20]"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.value} value={rt.value}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Notes (optional, max 600 chars)
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe blocked entrance, signage issue, or current lane occupancy..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F47A20]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Photo Evidence (optional, JPEG/PNG/WebP up to 2 MB)
            </label>
            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-[#F47A20] cursor-pointer text-xs text-stone-600">
              <Upload className="w-4 h-4 text-[#F47A20]" />
              <span className="truncate">
                {photoFile ? photoFile.name : 'Choose photo file...'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <p className="text-[11px] text-stone-500">
            Reports are queued for moderation and conservatively adjust estimated zone confidence.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-medium hover:bg-[#C95712] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
