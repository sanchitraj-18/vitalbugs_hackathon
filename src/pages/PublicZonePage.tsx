import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Footprints,
  Navigation,
  Ruler,
  ShieldCheck,
} from 'lucide-react';
import { db, tsToMillis } from '../lib/firebase';
import { useParkwise } from '../context/ParkwiseContext';
import { INDIAN_CAR_MODELS } from '../data/carModels';
import { ParkingZone, PilotArea, VehicleType } from '../types/parkwise';
import { ParkwiseLogo } from '../components/AppShell';
import {
  ApprovalIndicator,
  AvailabilityIndicator,
  CarFitBadge,
  DemoBadge,
  SensorReliabilityBadge,
} from '../components/StatusIndicators';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { t } from '../i18n/translations';

export function PublicZonePage() {
  const { id } = useParams<{ id: string }>();
  const {
    zones,
    getZoneAvailability,
    getCarFitForZone,
    selectedCarModelId,
    setSelectedCarModelId,
    language,
    trackAnalytics,
  } = useParkwise();
  const [fetchedZone, setFetchedZone] = useState<ParkingZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);

  const localMatch = zones.find((z) => z.id === id && z.approvalStatus === 'APPROVED') || null;

  useEffect(() => {
    let active = true;
    async function loadPublicZone() {
      if (!id) {
        setLoading(false);
        return;
      }
      if (localMatch) {
        setFetchedZone(localMatch);
        setLoading(false);
        trackAnalytics('ZONE_VIEW', localMatch.area, localMatch.id);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'parking_zones', id));
        if (active && snap.exists()) {
          const z = snap.data();
          if (z.approvalStatus === 'APPROVED') {
            const loaded: ParkingZone = {
              id: snap.id,
              name: String(z.name || ''),
              area: (z.area as PilotArea) || 'Sitabuldi',
              sideLane: String(z.sideLane || ''),
              nearbyMainRoad: String(z.nearbyMainRoad || ''),
              lat: Number(z.lat || 21.1458),
              lng: Number(z.lng || 79.0882),
              svgX: Number(z.svgX || 450),
              svgY: Number(z.svgY || 250),
              entranceLat: Number(z.entranceLat || z.lat || 21.1458),
              entranceLng: Number(z.entranceLng || z.lng || 79.0882),
              entranceInstructions: String(z.entranceInstructions || ''),
              walkingDistanceMeters: Number(z.walkingDistanceMeters || 150),
              vehicleTypes: Array.isArray(z.vehicleTypes) ? (z.vehicleTypes as VehicleType[]) : ['car'],
              approvedCapacity: Number(z.approvedCapacity || 10),
              bayLengthMm: Number(z.bayLengthMm || 4800),
              bayWidthMm: Number(z.bayWidthMm || 2250),
              laneWidthMm: Number(z.laneWidthMm || 3800),
              hasSensor: Boolean(z.hasSensor),
              sensorId: z.sensorId ? String(z.sensorId) : undefined,
              sensorStatus: z.sensorStatus === 'ONLINE' || z.sensorStatus === 'OFFLINE' ? z.sensorStatus : undefined,
              sensorFreeBays: typeof z.sensorFreeBays === 'number' ? z.sensorFreeBays : undefined,
              sensorUpdatedAt: z.sensorUpdatedAt ? tsToMillis(z.sensorUpdatedAt) : null,
              operatingSchedule: String(z.operatingSchedule || ''),
              parkingRules: String(z.parkingRules || ''),
              restrictions: String(z.restrictions || ''),
              approvalStatus: 'APPROVED',
              authorityReference: String(z.authorityReference || ''),
              approvedBy: '',
              lastVerifiedAt: z.lastVerifiedAt ? tsToMillis(z.lastVerifiedAt) : null,
              lastVerifiedBy: String(z.lastVerifiedBy || ''),
              verifierEstimatedFree: Number(z.verifierEstimatedFree ?? -1),
              verifierObservedAt: z.verifierObservedAt ? tsToMillis(z.verifierObservedAt) : null,
              hasConflictingReports: Boolean(z.hasConflictingReports),
              isDemo: Boolean(z.isDemo),
              createdBy: '',
              createdAt: tsToMillis(z.createdAt),
              updatedAt: tsToMillis(z.updatedAt),
            };
            setFetchedZone(loaded);
          }
        }
      } catch {
        // Public pages gracefully show not available if unapproved or missing
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPublicZone();
    return () => {
      active = false;
    };
  }, [id, localMatch, trackAnalytics]);

  const zone = localMatch || fetchedZone;
  const avail = zone ? getZoneAvailability(zone) : null;
  const pageUrl = window.location.href;

  return (
    <div className="min-h-screen bg-[#FFF9F4] text-[#242424] flex flex-col">
      <header className="bg-white border-b border-stone-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/">
          <ParkwiseLogo />
        </Link>
        <Link
          to="/driver"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C95712] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Find Nearby Zones
        </Link>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-8">
        {loading ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-500">
            Loading verified zone signage details...
          </div>
        ) : !zone || !avail ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
            <h1 className="font-display text-xl text-[#242424]">Zone Not Publicly Available</h1>
            <p className="text-sm text-stone-600">
              This parking zone either does not exist or has not received active authority approval.
            </p>
            <Link
              to="/driver"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712]"
            >
              Browse Approved Zones
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-6 border-b border-stone-200 bg-[#FFF1E5]/60 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <ApprovalIndicator status={zone.approvalStatus} />
                <DemoBadge isDemo={zone.isDemo} />
                <span className="text-xs font-mono text-stone-600">{zone.area}</span>
              </div>
              <h1 className="font-display text-2xl text-[#242424]">{zone.name}</h1>
              <p className="text-sm text-stone-600">
                {zone.sideLane} · Near {zone.nearbyMainRoad}
              </p>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <AvailabilityIndicator
                      status={avail.status}
                      estimatedFree={avail.estimatedFree}
                      capacity={zone.approvedCapacity}
                    />
                    <SensorReliabilityBadge
                      reliabilityTier={avail.reliabilityTier}
                      isSensorBacked={avail.isSensorBacked}
                      sensorId={zone.sensorId}
                    />
                  </div>
                  <p className="text-xs text-stone-600">{avail.explanation}</p>
                </div>
                <div className="text-xs text-stone-600 space-y-1">
                  <p className="font-semibold text-[#242424] tabular-nums">
                    Capacity: {zone.approvedCapacity} bays
                  </p>
                  <p>Updated: {avail.lastVerifiedLabel}</p>
                </div>
              </div>

              {/* Public Car Fit Verification */}
              {(() => {
                const fit = getCarFitForZone(zone);
                return (
                  <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424]">
                        <Ruler className="w-4 h-4 text-[#F47A20]" /> Check If Your Car Fits 100%
                      </span>
                      <CarFitBadge fit={fit} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Select your car model"
                        value={selectedCarModelId}
                        onChange={(e) => setSelectedCarModelId(e.target.value)}
                        className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#242424]"
                      >
                        {INDIAN_CAR_MODELS.map((car) => (
                          <option key={car.id} value={car.id}>
                            {car.brand} {car.model} ({car.lengthMm} × {car.widthMm} mm)
                          </option>
                        ))}
                      </select>
                      <span className="text-[11px] font-mono tabular-nums text-stone-600">
                        Bay: {zone.bayLengthMm} × {zone.bayWidthMm} mm · Lane: {zone.laneWidthMm} mm
                      </span>
                    </div>
                    <p className="text-xs text-stone-700">{fit.summary}</p>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FFF9F4] border border-stone-200 space-y-1">
                  <p className="font-semibold text-[#C95712]">Entrance Guidance</p>
                  <p className="text-stone-700 leading-relaxed">{zone.entranceInstructions}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FFF9F4] border border-stone-200 space-y-1.5">
                  <p className="font-semibold text-[#242424] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#F47A20]" /> {zone.operatingSchedule}
                  </p>
                  <p className="text-stone-600 flex items-center gap-1.5">
                    <Footprints className="w-3.5 h-3.5 text-[#F47A20]" /> {zone.walkingDistanceMeters}m walk
                  </p>
                  <p className="text-stone-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C95712]" /> {zone.authorityReference}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <h2 className="font-semibold text-sm text-[#242424]">Restrictions &amp; Rules</h2>
                <p className="text-stone-700">{zone.restrictions}</p>
                <p className="text-stone-600">{zone.parkingRules}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-stone-200 bg-stone-50">
                <div className="text-xs text-stone-600 max-w-xs">
                  <p className="font-semibold text-[#242424] mb-1">Zone Signage QR</p>
                  <p>Public URL: /zone/{zone.id}. No personal user or session data is exposed.</p>
                </div>
                <div className="p-2 bg-white rounded-xl border border-stone-200">
                  <QRCodeSVG value={pageUrl} size={88} fgColor="#242424" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFF1E5] border border-[#F47A20]/30 text-xs text-[#242424]">
                {t(language, 'disclaimerBanner')}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${zone.entranceLat},${zone.entranceLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
                >
                  <Navigation className="w-4 h-4" />
                  {t(language, 'navigateMaps')}
                </a>
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  {t(language, 'reportIssue')}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {showReport && zone && (
        <ReportIssueModal zone={zone} onClose={() => setShowReport(false)} />
      )}
    </div>
  );
}
