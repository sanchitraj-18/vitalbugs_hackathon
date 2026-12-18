import React, { useState } from 'react';
import { Store } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useParkwise } from '../context/ParkwiseContext';
import { PilotArea } from '../types/parkwise';
import { DemoBadge } from '../components/StatusIndicators';
import { ReportIssueModal } from '../components/ReportIssueModal';

export function MerchantPortal() {
  const { merchants, zones, saveMerchantProfile, settings, userProfile } = useParkwise();

  const existingProfile =
    merchants.find((m) => (userProfile ? m.ownerId === userProfile.uid : m.isDemo)) || null;

  const [businessName, setBusinessName] = useState(existingProfile?.businessName || '');
  const [area, setArea] = useState<PilotArea>(existingProfile?.area || 'Sitabuldi');
  const [streetAddress, setStreetAddress] = useState(existingProfile?.streetAddress || '');
  const [deliveryRestrictions, setDeliveryRestrictions] = useState(
    existingProfile?.deliveryRestrictions || ''
  );
  const [parkingRequestNotes, setParkingRequestNotes] = useState(
    existingProfile?.parkingRequestNotes || ''
  );
  const [offerTitle, setOfferTitle] = useState(existingProfile?.offerTitle || '');
  const [offerDetails, setOfferDetails] = useState(existingProfile?.offerDetails || '');
  const [saving, setSaving] = useState(false);
  const [showAccessReport, setShowAccessReport] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await saveMerchantProfile({
      id: existingProfile?.id,
      businessName,
      area,
      streetAddress,
      deliveryRestrictions,
      parkingRequestNotes,
      offerTitle: settings.offersEnabled ? offerTitle : '',
      offerDetails: settings.offersEnabled ? offerDetails : '',
    });
    setSaving(false);
  };

  return (
    <AppShell title="Merchant Profile & Requests">
      <div className="space-y-6">
        <div className="p-4 rounded-2xl bg-[#FFF1E5] border border-[#F47A20]/30 text-xs text-[#242424] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 max-w-2xl">
            <Store className="w-4 h-4 text-[#C95712] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Administrator Approval Required</p>
              <p className="text-stone-700 mt-0.5">
                Merchants can maintain business profiles, delivery restriction windows, parking signage requests, and optional customer offers. All changes enter PENDING review for an Administrator.
              </p>
            </div>
          </div>
          {zones.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAccessReport(true)}
              className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold hover:bg-stone-50 shrink-0"
            >
              Report Shopfront Access Issue
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg text-[#242424]">Business Profile &amp; Submissions</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Business Name
                </label>
                <input
                  required
                  maxLength={120}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Vidarbha Book Depot"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Nagpur Pilot Area
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value as PilotArea)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="Sitabuldi">Sitabuldi</option>
                  <option value="Dharampeth">Dharampeth</option>
                  <option value="Sadar">Sadar</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Street &amp; Lane Address
              </label>
              <input
                required
                maxLength={200}
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="Shop lane, nearby crossroad, landmark..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Delivery &amp; Loading Window Restrictions
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={deliveryRestrictions}
                onChange={(e) => setDeliveryRestrictions(e.target.value)}
                placeholder="Specify delivery vehicle hours and shopfront loading rules..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Business Parking Information Request
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={parkingRequestNotes}
                onChange={(e) => setParkingRequestNotes(e.target.value)}
                placeholder="Request signage clarification, two-wheeler rack review, or visitor guidance..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            {settings.offersEnabled && (
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <p className="text-xs font-semibold text-[#C95712]">
                  Optional Side-Lane Visitor Offer (Requires Admin Approval)
                </p>
                <input
                  maxLength={120}
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="Offer title (e.g. 10% discount for side-lane parkers)"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
                <input
                  maxLength={300}
                  value={offerDetails}
                  onChange={(e) => setOfferDetails(e.target.value)}
                  placeholder="Offer terms and valid hours..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50"
            >
              {saving ? 'Submitting...' : 'Submit for Admin Review'}
            </button>
          </form>

          {/* Listed Merchant Submissions */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200">
              <h2 className="font-display text-lg text-[#242424]">Merchant Requests ({merchants.length})</h2>
            </div>
            {merchants.length === 0 ? (
              <div className="p-6 text-center text-sm text-stone-500">
                No merchant profiles submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {merchants.map((m) => (
                  <div key={m.id} className="p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-[#242424]">
                        <span>{m.businessName}</span>
                        <DemoBadge isDemo={m.isDemo} />
                      </div>
                      <span
                        className={`font-mono font-semibold ${
                          m.approvalStatus === 'APPROVED'
                            ? 'text-emerald-700'
                            : m.approvalStatus === 'REJECTED'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {m.approvalStatus}
                      </span>
                    </div>
                    <p className="text-stone-600">{m.area} · {m.streetAddress}</p>
                    {m.deliveryRestrictions && (
                      <p className="text-stone-500">Delivery: {m.deliveryRestrictions}</p>
                    )}
                    {m.offerTitle && (
                      <p className="text-[#C95712] font-medium">Offer: {m.offerTitle}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showAccessReport && zones[0] && (
        <ReportIssueModal zone={zones[0]} onClose={() => setShowAccessReport(false)} />
      )}
    </AppShell>
  );
}
