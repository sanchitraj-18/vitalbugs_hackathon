import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bike,
  Car,
  Crosshair,
  Footprints,
  List,
  Map as MapIcon,
  Navigation,
  Radio,
  Ruler,
  Search,
} from 'lucide-react';
import { useParkwise } from '../context/ParkwiseContext';
import { QUICK_DESTINATIONS } from '../data/demoData';
import { INDIAN_CAR_MODELS } from '../data/carModels';
import { AvailabilityStatus, ParkingZone, PilotArea } from '../types/parkwise';
import { t } from '../i18n/translations';
import { AppShell } from '../components/AppShell';
import { ActiveSessionBanner } from '../components/ActiveSessionBanner';
import { NagpurMap } from '../components/NagpurMap';
import {
  ApprovalIndicator,
  AvailabilityIndicator,
  CarFitBadge,
  DemoBadge,
  SensorReliabilityBadge,
} from '../components/StatusIndicators';
import { ZoneDetailModal } from '../components/ZoneDetailModal';
import { ReportIssueModal } from '../components/ReportIssueModal';

const AVAILABILITY_ORDER: Record<AvailabilityStatus, number> = {
  'LIKELY AVAILABLE': 0,
  LIMITED: 1,
  UNKNOWN: 2,
  'REPORTED FULL': 3,
};

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function DriverDashboard({
  defaultView = 'list',
  quotaExceeded = false,
}: {
  defaultView?: 'list' | 'map';
  quotaExceeded?: boolean;
}) {
  const {
    zones,
    vehicleType,
    setVehicleType,
    selectedCarModelId,
    selectedCarModel,
    setSelectedCarModelId,
    recentSearches,
    addRecentSearch,
    getZoneAvailability,
    getCarFitForZone,
    startParkingSession,
    trackAnalytics,
    language,
    userProfile,
    loadingData,
    productionMode,
  } = useParkwise();

  const [searchParams] = useSearchParams();
  const initialArea = searchParams.get('area');

  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState<PilotArea | 'ALL'>(
    initialArea === 'Sitabuldi' || initialArea === 'Dharampeth' || initialArea === 'Sadar'
      ? initialArea
      : 'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<AvailabilityStatus | 'ALL'>('ALL');
  const [maxWalkMeters, setMaxWalkMeters] = useState<number>(5000);
  const [only100PercentFit, setOnly100PercentFit] = useState(false);
  const [onlySensorZones, setOnlySensorZones] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'availability' | 'reliability'>('distance');
  const [viewMode, setViewMode] = useState<'list' | 'map'>(defaultView);
  const [manualLocation, setManualLocation] = useState('Variety Square, Nagpur');
  const [showManualInput, setShowManualInput] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [selectedZone, setSelectedZone] = useState<ParkingZone | null>(null);
  const [mapSelectedZoneId, setMapSelectedZoneId] = useState<string | null>(null);
  const [reportZone, setReportZone] = useState<ParkingZone | null>(null);

  useEffect(() => {
    setViewMode(defaultView);
  }, [defaultView]);

  const approvedZones = useMemo(
    () => zones.filter((z) => z.approvalStatus === 'APPROVED'),
    [zones]
  );

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return approvedZones
      .filter((z) => {
        if (areaFilter !== 'ALL' && z.area !== areaFilter) return false;
        if (!z.vehicleTypes.includes(vehicleType)) return false;
        if (z.walkingDistanceMeters > maxWalkMeters) return false;
        const avail = getZoneAvailability(z);
        if (statusFilter !== 'ALL' && avail.status !== statusFilter) return false;
        if (onlySensorZones && !avail.isSensorBacked) return false;
        if (vehicleType === 'car' && only100PercentFit) {
          const fit = getCarFitForZone(z);
          if (!fit.fits100Percent) return false;
        }
        if (q) {
          const hay = `${z.name} ${z.area} ${z.sideLane} ${z.nearbyMainRoad}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((z) => {
        const avail = getZoneAvailability(z);
        const fit = getCarFitForZone(z);
        const distFromUser = userCoords
          ? haversineMeters(userCoords.lat, userCoords.lng, z.lat, z.lng)
          : z.walkingDistanceMeters;
        return { zone: z, avail, fit, distFromUser };
      })
      .sort((a, b) => {
        if (sortBy === 'reliability') {
          const sensorDiff = (b.avail.isSensorBacked ? 1 : 0) - (a.avail.isSensorBacked ? 1 : 0);
          if (sensorDiff !== 0) return sensorDiff;
        }
        if (sortBy === 'availability') {
          const diff = AVAILABILITY_ORDER[a.avail.status] - AVAILABILITY_ORDER[b.avail.status];
          if (diff !== 0) return diff;
        }
        return a.distFromUser - b.distFromUser;
      });
  }, [
    approvedZones,
    areaFilter,
    vehicleType,
    maxWalkMeters,
    statusFilter,
    onlySensorZones,
    only100PercentFit,
    searchQuery,
    getZoneAvailability,
    getCarFitForZone,
    userCoords,
    sortBy,
  ]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation unavailable. Enter a manual Nagpur landmark instead.');
      setShowManualInput(true);
      return;
    }
    setGeoMessage('Detecting your coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setManualLocation(
          `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        );
        setGeoMessage('Location updated.');
      },
      () => {
        setGeoMessage('Location permission declined. Using manual Nagpur landmark.');
        setShowManualInput(true);
      },
      { timeout: 6000 }
    );
  };

  const handleQuickDestination = (dest: (typeof QUICK_DESTINATIONS)[number]) => {
    setAreaFilter(dest.area);
    setSearchQuery('');
    setUserCoords({ lat: dest.lat, lng: dest.lng });
    setManualLocation(dest.label);
    addRecentSearch(dest.label);
    trackAnalytics('SEARCH', dest.area);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      addRecentSearch(searchQuery.trim());
      trackAnalytics('SEARCH', areaFilter === 'ALL' ? 'Nagpur' : areaFilter);
    }
  };

  return (
    <AppShell title={viewMode === 'map' ? t(language, 'driverMap') : t(language, 'driverHome')}>
      <div className="space-y-6">
        <ActiveSessionBanner />

        {/* Greeting + Location + Vehicle Selector */}
        <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#C95712]">
                {userProfile ? `Welcome back, ${userProfile.displayName}` : 'Nagpur Driver Discovery'}
              </p>
              <p className="text-sm text-stone-600 mt-0.5">
                Reference point: <span className="font-semibold text-[#242424]">{manualLocation}</span>
                {geoMessage ? ` · ${geoMessage}` : ''}
              </p>
            </div>

            {/* Vehicle Selector */}
            <div className="inline-flex items-center p-1 bg-stone-100 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setVehicleType('car')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  vehicleType === 'car'
                    ? 'bg-white text-[#242424] shadow-xs'
                    : 'text-stone-600 hover:text-[#242424]'
                }`}
              >
                <Car className="w-4 h-4 text-[#F47A20]" />
                {t(language, 'vehicleCar')}
              </button>
              <button
                type="button"
                onClick={() => setVehicleType('two_wheeler')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  vehicleType === 'two_wheeler'
                    ? 'bg-white text-[#242424] shadow-xs'
                    : 'text-stone-600 hover:text-[#242424]'
                }`}
              >
                <Bike className="w-4 h-4 text-[#F47A20]" />
                {t(language, 'vehicleTwoWheeler')}
              </button>
            </div>
          </div>

          {/* Search & Location Controls */}
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(language, 'searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F47A20]"
              />
            </div>

            <div className="md:col-span-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50 whitespace-nowrap"
              >
                <Crosshair className="w-4 h-4 text-[#F47A20]" />
                {t(language, 'useCurrentLocation')}
              </button>
              <button
                type="button"
                onClick={() => setShowManualInput((prev) => !prev)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 whitespace-nowrap"
              >
                {t(language, 'manualLocation')}
              </button>

              {/* Map / List Toggle */}
              <div className="ml-auto inline-flex items-center p-1 bg-stone-100 rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'list' ? 'bg-white text-[#242424] shadow-xs' : 'text-stone-600'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> {t(language, 'listView')}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'map' ? 'bg-white text-[#242424] shadow-xs' : 'text-stone-600'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" /> {t(language, 'mapView')}
                </button>
              </div>
            </div>
          </form>

          {showManualInput && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={manualLocation}
                onChange={(e) => setManualLocation(e.target.value)}
                placeholder="Enter Nagpur area or landmark..."
                className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#F47A20]"
              />
              <button
                type="button"
                onClick={() => {
                  addRecentSearch(manualLocation);
                  setShowManualInput(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
              >
                Apply
              </button>
            </div>
          )}

          {/* Quick Destinations */}
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-stone-600">{t(language, 'quickDestinations')}</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => handleQuickDestination(dest)}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF9F4] border border-stone-200 text-xs font-medium text-[#242424] hover:border-[#F47A20] hover:bg-[#FFF1E5] transition-colors"
                >
                  {dest.label}
                </button>
              ))}
            </div>
          </div>

          {/* Car Model Selector & Dimension Fit Check */}
          {vehicleType === 'car' && (
            <div className="p-3.5 rounded-xl bg-[#FFF9F4] border border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C95712]">
                  <Ruler className="w-4 h-4 shrink-0" />
                  <span>Your Car Model:</span>
                </div>
                <select
                  aria-label="Select your car model for dimension fit guarantee"
                  value={selectedCarModelId}
                  onChange={(e) => setSelectedCarModelId(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-[#242424] min-w-[230px]"
                >
                  {INDIAN_CAR_MODELS.map((car) => (
                    <option key={car.id} value={car.id}>
                      {car.brand} {car.model} ({car.category}) · {car.lengthMm} × {car.widthMm} mm
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-mono tabular-nums text-stone-600">
                  {selectedCarModel.lengthMm}mm L × {selectedCarModel.widthMm}mm W · {selectedCarModel.turningRadiusM}m turn radius
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 font-medium text-[#242424] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={only100PercentFit}
                    onChange={(e) => setOnly100PercentFit(e.target.checked)}
                    className="w-4 h-4 accent-[#F47A20]"
                  />
                  <span>100% Fit Only</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-medium text-[#242424] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlySensorZones}
                    onChange={(e) => setOnlySensorZones(e.target.checked)}
                    className="w-4 h-4 accent-[#0284C7]"
                  />
                  <Radio className="w-3.5 h-3.5 text-sky-600" />
                  <span>Live Sensor Lanes (3/area)</span>
                </label>
              </div>
            </div>
          )}

          {vehicleType === 'two_wheeler' && (
            <div className="flex items-center justify-end text-xs">
              <label className="inline-flex items-center gap-1.5 font-medium text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlySensorZones}
                  onChange={(e) => setOnlySensorZones(e.target.checked)}
                  className="w-4 h-4 accent-[#0284C7]"
                />
                <Radio className="w-3.5 h-3.5 text-sky-600" />
                <span>Live Sensor Lanes Only (Highly Reliable)</span>
              </label>
            </div>
          )}

          {/* Filters Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-stone-100">
            <select
              aria-label="Filter by pilot area"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value as PilotArea | 'ALL')}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#242424]"
            >
              <option value="ALL">{t(language, 'filterAllAreas')}</option>
              <option value="Sitabuldi">Sitabuldi</option>
              <option value="Dharampeth">Dharampeth</option>
              <option value="Sadar">Sadar</option>
            </select>

            <select
              aria-label="Filter by availability status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AvailabilityStatus | 'ALL')}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#242424]"
            >
              <option value="ALL">{t(language, 'filterAllStatuses')}</option>
              <option value="LIKELY AVAILABLE">Likely Available</option>
              <option value="LIMITED">Limited</option>
              <option value="REPORTED FULL">Reported Full</option>
              <option value="UNKNOWN">Unknown</option>
            </select>

            <select
              aria-label="Filter by walking distance"
              value={maxWalkMeters}
              onChange={(e) => setMaxWalkMeters(Number(e.target.value))}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#242424]"
            >
              <option value={5000}>Any Walk Distance</option>
              <option value={150}>Up to 150m walk</option>
              <option value={250}>Up to 250m walk</option>
              <option value={400}>Up to 400m walk</option>
            </select>

            <select
              aria-label="Sort parking zones"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'distance' | 'availability' | 'reliability')}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#242424]"
            >
              <option value="distance">{t(language, 'sortByDistance')}</option>
              <option value="availability">{t(language, 'sortByAvailability')}</option>
              <option value="reliability">Sensor Reliability First</option>
            </select>
          </div>

          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
              <span className="font-semibold">Recent:</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setSearchQuery(term.split('/')[0].trim())}
                  className="hover:text-[#C95712] underline underline-offset-2"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Map View */}
        {viewMode === 'map' && (
          <NagpurMap
            zones={filteredZones.map((item) => item.zone)}
            selectedZoneId={mapSelectedZoneId || filteredZones[0]?.zone.id || null}
            onSelectZone={(z) => {
              setMapSelectedZoneId(z.id);
              setSelectedZone(z);
              trackAnalytics('ZONE_VIEW', z.area, z.id);
            }}
            activeArea={areaFilter}
            userLocation={userCoords}
            quotaExceeded={quotaExceeded}
          />
        )}

        {/* Results List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-[#242424]">
              Approved Side-Lane Zones ({filteredZones.length})
            </h2>
            <p className="text-xs text-stone-500">
              {productionMode ? 'Verified Production Data' : 'Demo Preview Mode [DEMO]'}
            </p>
          </div>

          {loadingData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 rounded-2xl bg-white border border-stone-200 animate-pulse" />
              ))}
            </div>
          ) : filteredZones.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-2">
              <p className="font-semibold text-sm text-[#242424]">
                {approvedZones.length === 0 && productionMode
                  ? 'No verified zones have been published in Production Mode yet.'
                  : 'No approved parking zones match your current filters.'}
              </p>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                {approvedZones.length === 0 && productionMode
                  ? 'Switch to Demo Mode in the sidebar to inspect illustrative Nagpur zones, or sign in as an Administrator to approve new zones.'
                  : 'Try expanding walking distance, switching vehicle compatibility, or selecting All Pilot Areas.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredZones.map(({ zone, avail, fit, distFromUser }) => (
                <article
                  key={zone.id}
                  className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#F47A20]/60 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ApprovalIndicator status={zone.approvalStatus} />
                        <DemoBadge isDemo={zone.isDemo} />
                        <SensorReliabilityBadge
                          reliabilityTier={avail.reliabilityTier}
                          isSensorBacked={avail.isSensorBacked}
                          sensorId={zone.sensorId}
                        />
                      </div>
                      <span className="text-xs font-mono text-stone-500">{zone.area}</span>
                    </div>

                    <div>
                      <h3
                        onClick={() => {
                          setSelectedZone(zone);
                          trackAnalytics('ZONE_VIEW', zone.area, zone.id);
                        }}
                        className="font-display text-lg text-[#242424] hover:text-[#C95712] cursor-pointer leading-snug"
                      >
                        {zone.name}
                      </h3>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {zone.sideLane} · Near {zone.nearbyMainRoad}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <AvailabilityIndicator
                        status={avail.status}
                        estimatedFree={avail.estimatedFree}
                        capacity={zone.approvedCapacity}
                      />
                      {vehicleType === 'car' && <CarFitBadge fit={fit} />}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 pt-1">
                      <span className="inline-flex items-center gap-1 tabular-nums font-medium">
                        <Footprints className="w-3.5 h-3.5 text-[#F47A20]" />
                        {distFromUser}m away
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Capacity: {zone.approvedCapacity} bays</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Bay {(zone.bayLengthMm / 1000).toFixed(2)}×{(zone.bayWidthMm / 1000).toFixed(2)}m
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{avail.isSensorBacked ? avail.lastVerifiedLabel : `Verified: ${avail.lastVerifiedLabel}`}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedZone(zone);
                          trackAnalytics('ZONE_VIEW', zone.area, zone.id);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                      >
                        Details &amp; QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportZone(zone)}
                        className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                        title="Report an issue"
                        aria-label="Report an issue"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      </button>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${zone.entranceLat},${zone.entranceLng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                        title="Open Google Maps Directions"
                        aria-label="Open Google Maps Directions"
                      >
                        <Navigation className="w-4 h-4 text-[#F47A20]" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => startParkingSession(zone, vehicleType)}
                      className="px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712] transition-colors whitespace-nowrap"
                    >
                      {t(language, 'iParkedHere')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedZone && (
        <ZoneDetailModal zone={selectedZone} onClose={() => setSelectedZone(null)} />
      )}
      {reportZone && (
        <ReportIssueModal zone={reportZone} onClose={() => setReportZone(null)} />
      )}
    </AppShell>
  );
}
