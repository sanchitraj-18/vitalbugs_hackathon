import React, { useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Layers, MapPin, Navigation } from 'lucide-react';
import { AvailabilityStatus, ParkingZone, PilotArea } from '../types/parkwise';
import { useParkwise } from '../context/ParkwiseContext';
import { AvailabilityIndicator, DemoBadge, SensorReliabilityBadge } from './StatusIndicators';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

const STATUS_PIN_COLORS: Record<AvailabilityStatus, { bg: string; border: string; glyph: string }> = {
  'LIKELY AVAILABLE': { bg: '#059669', border: '#065F46', glyph: '#FFFFFF' },
  LIMITED: { bg: '#D97706', border: '#92400E', glyph: '#FFFFFF' },
  'REPORTED FULL': { bg: '#E11D48', border: '#9F1239', glyph: '#FFFFFF' },
  UNKNOWN: { bg: '#57534E', border: '#292524', glyph: '#FFFFFF' },
};

function GoogleZoneMarker({
  zone,
  status,
  selected,
  onSelect,
}: {
  zone: ParkingZone;
  status: AvailabilityStatus;
  selected: boolean;
  onSelect: (z: ParkingZone) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = STATUS_PIN_COLORS[status];
  const isSensor = Boolean(zone.hasSensor && zone.sensorStatus === 'ONLINE');

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: zone.lat, lng: zone.lng }}
        onClick={() => onSelect(zone)}
        title={isSensor ? `${zone.name} · Live Sensor (${zone.sensorId})` : zone.name}
      >
        <div className="relative">
          <Pin
            background={selected ? '#F47A20' : colors.bg}
            borderColor={isSensor ? '#0284C7' : selected ? '#C95712' : colors.border}
            glyphColor={colors.glyph}
            scale={selected ? 1.25 : isSensor ? 1.08 : 1}
          />
          {isSensor && (
            <span
              className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-sky-500 border-2 border-white shadow-xs"
              aria-hidden="true"
            />
          )}
        </div>
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={() => {}}>
          <div className="p-1 text-[#242424]">
            <p className="font-semibold text-sm leading-snug">{zone.name}</p>
            <p className="text-xs text-stone-600 mt-0.5">{zone.sideLane}</p>
            <p className="text-xs font-medium mt-1">Status: {status}</p>
            {isSensor && (
              <p className="text-[11px] font-semibold text-sky-700 mt-0.5">
                HIGHLY RELIABLE · Live Sensor ({zone.sensorId})
              </p>
            )}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${zone.entranceLat},${zone.entranceLng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C95712] underline mt-1.5"
            >
              Directions <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function NagpurMap({
  zones,
  selectedZoneId,
  onSelectZone,
  activeArea,
  userLocation,
  quotaExceeded,
}: {
  zones: ParkingZone[];
  selectedZoneId: string | null;
  onSelectZone: (zone: ParkingZone) => void;
  activeArea: PilotArea | 'ALL';
  userLocation?: { lat: number; lng: number } | null;
  quotaExceeded?: boolean;
}) {
  const { getZoneAvailability, productionMode } = useParkwise();
  const canUseGoogleMaps = Boolean(GOOGLE_MAPS_API_KEY) && !quotaExceeded;
  const [mapMode, setMapMode] = useState<'google' | 'diagram'>(
    canUseGoogleMaps ? 'google' : 'diagram'
  );

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) || zones[0] || null,
    [zones, selectedZoneId]
  );

  const center = useMemo(() => {
    if (selectedZone) return { lat: selectedZone.lat, lng: selectedZone.lng };
    if (activeArea === 'Dharampeth') return { lat: 21.1415, lng: 79.0602 };
    if (activeArea === 'Sadar') return { lat: 21.1592, lng: 79.0778 };
    if (activeArea === 'Sitabuldi') return { lat: 21.1434, lng: 79.0795 };
    return { lat: 21.1485, lng: 79.073 };
  }, [selectedZone, activeArea]);

  return (
    <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-stone-200 bg-[#FFF9F4]">
        <div className="flex items-center gap-2 text-xs text-stone-700">
          <MapPin className="w-4 h-4 text-[#F47A20] shrink-0" />
          <span className="font-medium">
            {mapMode === 'google' && canUseGoogleMaps
              ? 'Nagpur Live Map (Google Maps)'
              : 'Nagpur Side-Lane Street Diagram'}
          </span>
          {!productionMode && (
            <span className="text-[11px] font-mono text-stone-500">· Demo markers</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canUseGoogleMaps && (
            <div className="inline-flex items-center p-0.5 bg-stone-100 rounded-lg border border-stone-200">
              <button
                type="button"
                onClick={() => setMapMode('google')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mapMode === 'google'
                    ? 'bg-white text-[#242424] shadow-sm'
                    : 'text-stone-600 hover:text-[#242424]'
                }`}
              >
                Google Maps
              </button>
              <button
                type="button"
                onClick={() => setMapMode('diagram')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mapMode === 'diagram'
                    ? 'bg-white text-[#242424] shadow-sm'
                    : 'text-stone-600 hover:text-[#242424]'
                }`}
              >
                Street Diagram
              </button>
            </div>
          )}
          {selectedZone && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedZone.entranceLat},${selectedZone.entranceLng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F47A20] text-white text-xs font-medium hover:bg-[#C95712] transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              Directions
            </a>
          )}
        </div>
      </div>

      {/* Map Viewport */}
      {mapMode === 'google' && canUseGoogleMaps ? (
        <div className="w-full h-[380px] md:h-[440px] relative">
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={center}
              center={center}
              defaultZoom={15}
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {zones.map((z) => {
                const avail = getZoneAvailability(z);
                return (
                  <GoogleZoneMarker
                    key={z.id}
                    zone={z}
                    status={avail.status}
                    selected={selectedZone?.id === z.id}
                    onSelect={onSelectZone}
                  />
                );
              })}
              {userLocation && (
                <AdvancedMarker position={userLocation} title="Your Location">
                  <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow" />
                </AdvancedMarker>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="relative w-full bg-[#FAF6F0]">
          <svg
            viewBox="0 0 720 440"
            className="w-full h-[340px] md:h-[420px] select-none"
            role="img"
            aria-label="Interactive Nagpur side-lane parking map for Sitabuldi, Dharampeth, and Sadar"
          >
            {/* Area background zones */}
            <rect x="0" y="0" width="720" height="440" fill="#FAF6F0" />
            <rect x="25" y="210" width="235" height="205" rx="18" fill="#FFF1E5" fillOpacity="0.6" stroke="#F47A20" strokeOpacity="0.2" />
            <rect x="295" y="205" width="275" height="190" rx="18" fill="#FFF1E5" fillOpacity="0.6" stroke="#F47A20" strokeOpacity="0.2" />
            <rect x="380" y="28" width="305" height="160" rx="18" fill="#FFF1E5" fillOpacity="0.6" stroke="#F47A20" strokeOpacity="0.2" />

            {/* Area labels */}
            <text x="42" y="236" className="text-[12px] font-semibold fill-[#C95712]">DHARAMPETH</text>
            <text x="312" y="230" className="text-[12px] font-semibold fill-[#C95712]">SITABULDI</text>
            <text x="400" y="54" className="text-[12px] font-semibold fill-[#C95712]">SADAR</text>

            {/* Main arterial roads */}
            <path d="M 35 305 L 330 285 L 590 270" stroke="#D6CFC7" strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M 35 305 L 330 285 L 590 270" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="8 6" fill="none" />
            <path d="M 465 30 L 465 390" stroke="#D6CFC7" strokeWidth="13" strokeLinecap="round" fill="none" />
            <path d="M 465 30 L 465 390" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="8 6" fill="none" />
            <path d="M 155 180 L 155 410" stroke="#D6CFC7" strokeWidth="11" strokeLinecap="round" fill="none" />
            <path d="M 370 115 L 660 115" stroke="#D6CFC7" strokeWidth="11" strokeLinecap="round" fill="none" />

            {/* Side lanes */}
            <path d="M 115 380 L 155 340 L 155 290" stroke="#E5DFD7" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 355 325 L 390 282 L 430 285" stroke="#E5DFD7" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 465 235 L 495 235 L 535 235" stroke="#E5DFD7" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 465 135 L 540 135 L 595 95" stroke="#E5DFD7" strokeWidth="6" strokeLinecap="round" fill="none" />

            {/* Road labels */}
            <text x="165" y="280" className="text-[10px] fill-stone-500">North Ambazari / WHC Rd</text>
            <text x="480" y="262" className="text-[10px] fill-stone-500">Sitabuldi Main Rd</text>
            <text x="505" y="106" className="text-[10px] fill-stone-500">Residency &amp; Mount Rd</text>

            {/* Landmarks */}
            <circle cx="465" cy="276" r="7" fill="#242424" />
            <text x="476" y="294" className="text-[10px] font-semibold fill-[#242424]">Variety Square</text>
            <circle cx="385" cy="306" r="6" fill="#242424" />
            <text x="335" y="346" className="text-[10px] font-semibold fill-[#242424]">Jhansi Rani Sq</text>

            {/* Walking route & entrance marker for selected zone */}
            {selectedZone && (
              <g>
                <line
                  x1={selectedZone.svgX}
                  y1={selectedZone.svgY}
                  x2={selectedZone.svgX + (selectedZone.area === 'Dharampeth' ? 18 : -18)}
                  y2={selectedZone.svgY + 26}
                  stroke="#F47A20"
                  strokeWidth="3"
                  strokeDasharray="5 4"
                />
                {/* Entrance marker */}
                <g transform={`translate(${selectedZone.svgX + (selectedZone.area === 'Dharampeth' ? 18 : -18)}, ${selectedZone.svgY + 26})`}>
                  <rect x="-10" y="-10" width="20" height="20" rx="5" fill="#242424" />
                  <text x="0" y="4" textAnchor="middle" className="text-[10px] font-bold fill-white">E</text>
                </g>
              </g>
            )}

            {/* Parking zone clickable markers */}
            {zones.map((z) => {
              const avail = getZoneAvailability(z);
              const isSelected = selectedZone?.id === z.id;
              const palette = STATUS_PIN_COLORS[avail.status];

              return (
                <g
                  key={z.id}
                  transform={`translate(${z.svgX}, ${z.svgY})`}
                  onClick={() => onSelectZone(z)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${z.name}, ${avail.status}${avail.isSensorBacked ? ', Live Sensor Highly Reliable' : ''}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectZone(z);
                    }
                  }}
                >
                  {avail.isSensorBacked && (
                    <circle
                      r={isSelected ? 17 : 14}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  {isSelected && (
                    <circle r="21" fill="#F47A20" fillOpacity="0.22" stroke="#F47A20" strokeWidth="2" />
                  )}
                  <circle
                    r={isSelected ? 13 : 10}
                    fill={palette.bg}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    y="3.5"
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-white pointer-events-none"
                  >
                    P
                  </text>
                  {avail.isSensorBacked && (
                    <circle cx="8" cy="-8" r="4" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />
                  )}
                </g>
              );
            })}
          </svg>

          {zones.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 p-6 text-center">
              <div className="max-w-sm">
                <Layers className="w-7 h-7 text-stone-400 mx-auto mb-2" />
                <p className="font-medium text-sm text-[#242424]">
                  No approved parking zones match this view yet.
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  In Production Mode, zones appear only after Administrator authority verification and approval.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected Zone Mini Bar + Legend */}
      <div className="px-4 py-3 border-t border-stone-200 bg-white space-y-2.5">
        {selectedZone && (() => {
          const selAvail = getZoneAvailability(selectedZone);
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm text-[#242424] truncate">{selectedZone.name}</p>
                  <DemoBadge isDemo={selectedZone.isDemo} />
                  <SensorReliabilityBadge
                    reliabilityTier={selAvail.reliabilityTier}
                    isSensorBacked={selAvail.isSensorBacked}
                    sensorId={selectedZone.sensorId}
                  />
                </div>
                <p className="text-xs text-stone-500 truncate mt-0.5">
                  {selectedZone.sideLane} · {selectedZone.walkingDistanceMeters}m walk to {selectedZone.nearbyMainRoad}
                </p>
              </div>
              <AvailabilityIndicator
                status={selAvail.status}
                estimatedFree={selAvail.estimatedFree}
                capacity={selectedZone.approvedCapacity}
              />
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Likely Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Limited
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Reported Full
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-600" /> Unknown
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-1 ring-sky-700" /> Live Sensor (Highly Reliable)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#242424] text-white text-[9px] font-bold">E</span> Entrance
            </span>
          </div>
          <span className="text-stone-500">
            Illustrative street map; markers do not establish legal parking authority.
          </span>
        </div>
      </div>
    </div>
  );
}
