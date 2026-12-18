import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Bike,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  Navigation,
  QrCode,
  Ruler,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ParkingZone } from '../types/parkwise';
import { INDIAN_CAR_MODELS } from '../data/carModels';
import { useParkwise } from '../context/ParkwiseContext';
import { t } from '../i18n/translations';
import {
  ApprovalIndicator,
  AvailabilityIndicator,
  CarFitBadge,
  DemoBadge,
  SensorReliabilityBadge,
} from './StatusIndicators';
import { ReportIssueModal } from './ReportIssueModal';

export function ZoneDetailModal({
  zone,
  onClose,
}: {
  zone: ParkingZone;
  onClose: () => void;
}) {
  const {
    getZoneAvailability,
    getCarFitForZone,
    selectedCarModelId,
    selectedCarModel,
    setSelectedCarModelId,
    startParkingSession,
    vehicleType,
    language,
  } = useParkwise();
  const avail = getZoneAvailability(zone);
  const fit = getCarFitForZone(zone);
  const [showReportModal, setShowReportModal] = useState(false);
  const [starting, setStarting] = useState(false);
  const publicUrl = `${window.location.origin}/zone/${zone.id}`;

  const handleParkedHere = async () => {
    setStarting(true);
    await startParkingSession(zone, vehicleType);
    setStarting(false);
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={zone.name}
      >
        <div className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-stone-200 shadow-xl">
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4 border-b border-stone-200 bg-[#FFF9F4]">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <ApprovalIndicator status={zone.approvalStatus} />
                <DemoBadge isDemo={zone.isDemo} />
                <span className="text-xs text-stone-500 font-mono">{zone.area}</span>
              </div>
              <h2 className="font-display text-xl text-[#242424] leading-snug">{zone.name}</h2>
              <p className="text-xs text-stone-600 mt-0.5">
                {zone.sideLane} · Near {zone.nearbyMainRoad}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 shrink-0"
              aria-label="Close zone details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Availability & Verification */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
              <div className="space-y-2">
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
                <p className="text-xs text-stone-600 max-w-md">{avail.explanation}</p>
              </div>
              <div className="text-right text-xs text-stone-600 space-y-1">
                <p className="font-semibold text-[#242424] tabular-nums">
                  Approved Capacity: {zone.approvedCapacity} bays
                </p>
                <p>Updated: {avail.lastVerifiedLabel}</p>
                <p className="text-[11px] text-stone-500">
                  {avail.isSensorBacked
                    ? `Sensor Telemetry (${zone.sensorId})`
                    : zone.lastVerifiedBy || 'Pending field check'}
                </p>
              </div>
            </div>

            {/* Car Model Dimension & 100% Fit Check */}
            <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#242424]">
                  <Ruler className="w-4 h-4 text-[#F47A20]" />
                  <span>Car Model Fit Verification</span>
                </div>
                <CarFitBadge fit={fit} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Test car model fit in this lane"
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
                <span className="text-[11px] text-stone-600 font-mono tabular-nums">
                  Bay: {zone.bayLengthMm} × {zone.bayWidthMm} mm · Lane Width: {zone.laneWidthMm} mm
                </span>
              </div>

              <p className="text-xs text-stone-700 leading-relaxed">{fit.summary}</p>
              <p className="text-[11px] text-stone-500">
                Selected vehicle: {selectedCarModel.brand} {selectedCarModel.model} ({selectedCarModel.lengthMm} mm L × {selectedCarModel.widthMm} mm W).
              </p>
            </div>

            {/* Key Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3.5 rounded-xl bg-[#FFF9F4] border border-stone-200 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C95712]">
                  <Navigation className="w-3.5 h-3.5" /> Entrance Instructions
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">{zone.entranceInstructions}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFF9F4] border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 text-xs text-stone-700">
                  <Footprints className="w-4 h-4 text-[#F47A20]" />
                  <span className="tabular-nums font-medium">{zone.walkingDistanceMeters}m walk</span>
                  <span className="text-stone-400">·</span>
                  <Clock className="w-4 h-4 text-[#F47A20]" />
                  <span>{zone.operatingSchedule}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-stone-700 pt-1">
                  <span className="font-semibold">Compatible:</span>
                  {zone.vehicleTypes.includes('car') && (
                    <span className="inline-flex items-center gap-1">
                      <Car className="w-3.5 h-3.5" /> Car
                    </span>
                  )}
                  {zone.vehicleTypes.includes('two_wheeler') && (
                    <span className="inline-flex items-center gap-1">
                      <Bike className="w-3.5 h-3.5" /> Two-wheeler
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-stone-500 pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C95712]" />
                  <span>Ref: {zone.authorityReference || 'Authority verification required'}</span>
                </div>
              </div>
            </div>

            {/* Rules & Restrictions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <h4 className="font-semibold text-[#242424] mb-1">Parking Rules</h4>
                <p className="text-stone-600 leading-relaxed">{zone.parkingRules}</p>
              </div>
              <div>
                <h4 className="font-semibold text-[#242424] mb-1">Restrictions</h4>
                <p className="text-stone-600 leading-relaxed">{zone.restrictions}</p>
              </div>
            </div>

            {/* Public QR Code Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-stone-200 bg-stone-50">
              <div className="space-y-1 max-w-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#242424]">
                  <QrCode className="w-4 h-4 text-[#F47A20]" /> Public Zone QR Page
                </div>
                <p className="text-xs text-stone-600">
                  Scan or open the public signage page to view verified rules and report issues without signing in.
                </p>
                <Link
                  to={`/zone/${zone.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C95712] hover:underline"
                >
                  Open /zone/{zone.id} <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <QRCodeSVG value={publicUrl} size={84} fgColor="#242424" />
              </div>
            </div>

            {/* Disclaimer */}
            <div className="p-3.5 rounded-xl bg-[#FFF1E5] border border-[#F47A20]/30 text-xs text-[#242424]">
              {t(language, 'disclaimerBanner')}
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${zone.entranceLat},${zone.entranceLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                >
                  <Navigation className="w-4 h-4 text-[#F47A20]" />
                  {t(language, 'navigateMaps')}
                </a>
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  {t(language, 'reportIssue')}
                </button>
              </div>

              {zone.approvalStatus === 'APPROVED' && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleParkedHere}
                  className="px-5 py-2.5 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] disabled:opacity-50 transition-colors"
                >
                  {starting ? 'Starting...' : t(language, 'iParkedHere')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showReportModal && (
        <ReportIssueModal zone={zone} onClose={() => setShowReportModal(false)} />
      )}
    </>
  );
}
