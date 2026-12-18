import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Check,
  Download,
  Plus,
  Radio,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useParkwise } from '../context/ParkwiseContext';
import { ApprovalIndicator, DemoBadge } from '../components/StatusIndicators';
import { ApprovalStatus, ModerationStatus, PilotArea, UserRole, VehicleType } from '../types/parkwise';

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminDashboard({
  section = 'overview',
}: {
  section?: 'overview' | 'zones' | 'reports' | 'users' | 'analytics';
}) {
  const {
    effectiveRole,
    zones,
    reports,
    sessions,
    verifications,
    merchants,
    auditLogs,
    analyticsEvents,
    allUsers,
    settings,
    productionMode,
    createZone,
    updateZoneStatus,
    moderateReport,
    reviewMerchant,
    assignUserRole,
    updateGlobalSettings,
  } = useParkwise();

  const isAdmin = effectiveRole === 'admin' || effectiveRole === 'super_admin';

  // Zone creation form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [zoneName, setZoneName] = useState('');
  const [zoneArea, setZoneArea] = useState<PilotArea>('Sitabuldi');
  const [sideLane, setSideLane] = useState('');
  const [nearbyMainRoad, setNearbyMainRoad] = useState('');
  const [entranceInstructions, setEntranceInstructions] = useState('');
  const [approvedCapacity, setApprovedCapacity] = useState(24);
  const [bayLengthMm, setBayLengthMm] = useState(4800);
  const [bayWidthMm, setBayWidthMm] = useState(2250);
  const [laneWidthMm, setLaneWidthMm] = useState(3800);
  const [hasSensor, setHasSensor] = useState(false);
  const [walkingDistanceMeters, setWalkingDistanceMeters] = useState(150);
  const [operatingSchedule, setOperatingSchedule] = useState('08:00 AM – 10:00 PM');
  const [parkingRules, setParkingRules] = useState('Park strictly inside marked white curb bays.');
  const [restrictions, setRestrictions] = useState('Follow local traffic signs; no driveway blocking.');
  const [authorityReference, setAuthorityReference] = useState('');
  const [allowCar, setAllowCar] = useState(true);
  const [allowTwoWheeler, setAllowTwoWheeler] = useState(true);
  const [zoneSearch, setZoneSearch] = useState('');
  const [zoneStatusFilter, setZoneStatusFilter] = useState<ApprovalStatus | 'ALL'>('ALL');
  const [modNotesById, setModNotesById] = useState<Record<string, string>>({});

  const sensorsByArea = useMemo(() => {
    const counts: Record<PilotArea, number> = { Sitabuldi: 0, Dharampeth: 0, Sadar: 0 };
    zones.forEach((z) => {
      if (z.hasSensor) {
        counts[z.area] = (counts[z.area] || 0) + 1;
      }
    });
    return counts;
  }, [zones]);

  const totalApprovedCapacity = useMemo(
    () =>
      zones
        .filter((z) => z.approvalStatus === 'APPROVED')
        .reduce((sum, z) => sum + z.approvedCapacity, 0),
    [zones]
  );

  const kpis = useMemo(() => {
    const totalZones = zones.length;
    const approvedZones = zones.filter((z) => z.approvalStatus === 'APPROVED').length;
    const pendingZones = zones.filter((z) => z.approvalStatus === 'PENDING').length;
    const suspendedZones = zones.filter((z) => z.approvalStatus === 'SUSPENDED').length;
    const openReports = reports.filter((r) => r.moderationStatus === 'OPEN').length;
    const activeSessions = sessions.filter((s) => s.status === 'ACTIVE' || s.status === 'STALE').length;
    return {
      totalZones,
      approvedZones,
      pendingZones,
      suspendedZones,
      openReports,
      activeSessions,
    };
  }, [zones, reports, sessions]);

  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    return zones.filter((z) => {
      if (zoneStatusFilter !== 'ALL' && z.approvalStatus !== zoneStatusFilter) return false;
      if (q && !`${z.name} ${z.area} ${z.sideLane}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [zones, zoneSearch, zoneStatusFilter]);

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const vehicleTypes: VehicleType[] = [];
    if (allowCar) vehicleTypes.push('car');
    if (allowTwoWheeler) vehicleTypes.push('two_wheeler');
    if (vehicleTypes.length === 0) vehicleTypes.push('car');

    const coordsByArea: Record<PilotArea, { lat: number; lng: number; svgX: number; svgY: number }> = {
      Sitabuldi: { lat: 21.1438, lng: 79.0805, svgX: 465, svgY: 265 },
      Dharampeth: { lat: 21.1421, lng: 79.0607, svgX: 160, svgY: 300 },
      Sadar: { lat: 21.1586, lng: 79.0769, svgX: 525, svgY: 125 },
    };
    const base = coordsByArea[zoneArea];

    const ok = await createZone({
      name: zoneName,
      area: zoneArea,
      sideLane,
      nearbyMainRoad,
      lat: base.lat,
      lng: base.lng,
      svgX: base.svgX,
      svgY: base.svgY,
      entranceLat: base.lat,
      entranceLng: base.lng,
      entranceInstructions,
      walkingDistanceMeters,
      vehicleTypes,
      approvedCapacity,
      bayLengthMm,
      bayWidthMm,
      laneWidthMm,
      hasSensor: hasSensor && sensorsByArea[zoneArea] < 3,
      operatingSchedule,
      parkingRules,
      restrictions,
      approvalStatus: 'PENDING',
      authorityReference,
    });
    if (ok) {
      setShowCreateForm(false);
      setZoneName('');
      setSideLane('');
      setNearbyMainRoad('');
      setEntranceInstructions('');
      setAuthorityReference('');
      setHasSensor(false);
    }
  };

  if (!isAdmin) {
    return (
      <AppShell title="Administrator Console">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="font-display text-xl text-[#242424]">Administrator Access Required</h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Only authorized Administrators and Super Administrators can manage parking zones, review evidence, moderate reports, or assign roles.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Administrator Governance Console">
      <div className="space-y-6">
        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200 rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {[
              { to: '/admin', key: 'overview', label: 'Overview' },
              { to: '/admin/zones', key: 'zones', label: 'Zones & Workflow' },
              { to: '/admin/reports', key: 'reports', label: 'Reports & Merchants' },
              { to: '/admin/users', key: 'users', label: 'Users & Settings' },
              { to: '/admin/analytics', key: 'analytics', label: 'Analytics' },
            ].map((tab) => (
              <Link
                key={tab.key}
                to={tab.to}
                className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  section === tab.key
                    ? 'bg-[#FFF1E5] text-[#C95712]'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'parkwise-zones-export.csv',
                ['ID', 'Name', 'Area', 'Side Lane', 'Status', 'Capacity', 'Authority Ref', 'Demo'],
                zones.map((z) => [
                  z.id,
                  z.name,
                  z.area,
                  z.sideLane,
                  z.approvalStatus,
                  z.approvedCapacity,
                  z.authorityReference,
                  z.isDemo ? 'YES' : 'NO',
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold hover:bg-stone-50"
          >
            <Download className="w-3.5 h-3.5 text-[#F47A20]" /> Export CSV
          </button>
        </div>

        {/* Overview KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Zones', value: kpis.totalZones },
            { label: 'Approved Bays', value: totalApprovedCapacity },
            { label: 'Pending Review', value: kpis.pendingZones },
            { label: 'Suspended', value: kpis.suspendedZones },
            { label: 'Open Reports', value: kpis.openReports },
            { label: 'Active Sessions', value: kpis.activeSessions },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-stone-200 rounded-2xl p-4">
              <p className="text-[11px] font-medium text-stone-500">{kpi.label}</p>
              <p className="font-display text-2xl text-[#242424] tabular-nums mt-1">{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Sensor Allocation Budget (3 expensive sensors per pilot area) */}
        {(section === 'overview' || section === 'zones') && (
          <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-semibold text-[#242424] flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-sky-600" />
                Live Sensor Allocation Budget (Max 3 Busy Lanes per Area)
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Expensive real-time sensors are allocated strictly to 3 high-turnover lanes per area (marked HIGHLY RELIABLE).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              {(['Sitabuldi', 'Dharampeth', 'Sadar'] as PilotArea[]).map((area) => (
                <div
                  key={area}
                  className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-semibold"
                >
                  {area}: {sensorsByArea[area]}/3 sensors
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ZONES MANAGEMENT */}
        {(section === 'overview' || section === 'zones') && (
          <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg text-[#242424]">
                  Parking Zone Approval &amp; Management
                </h2>
                <p className="text-xs text-stone-500">
                  Workflow: Submitted → Evidence Reviewed → Authority Reference Verified → Approved / Rejected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
              >
                <Plus className="w-4 h-4" /> Add Parking Zone
              </button>
            </div>

            {showCreateForm && (
              <form
                onSubmit={handleCreateZone}
                className="p-5 border-b border-stone-200 bg-[#FFF9F4] space-y-4"
              >
                <h3 className="font-semibold text-sm text-[#242424]">
                  Submit New Parking Zone (Starts as PENDING)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    placeholder="Zone Name"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={zoneArea}
                    onChange={(e) => setZoneArea(e.target.value as PilotArea)}
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Sitabuldi">Sitabuldi</option>
                    <option value="Dharampeth">Dharampeth</option>
                    <option value="Sadar">Sadar</option>
                  </select>
                  <input
                    required
                    value={authorityReference}
                    onChange={(e) => setAuthorityReference(e.target.value)}
                    placeholder="Authority Verification Ref (e.g. NMC-...)"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={sideLane}
                    onChange={(e) => setSideLane(e.target.value)}
                    placeholder="Side-lane name"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    required
                    value={nearbyMainRoad}
                    onChange={(e) => setNearbyMainRoad(e.target.value)}
                    placeholder="Nearby main road"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={approvedCapacity}
                      onChange={(e) => setApprovedCapacity(Number(e.target.value))}
                      placeholder="Capacity"
                      className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min={10}
                      max={2000}
                      value={walkingDistanceMeters}
                      onChange={(e) => setWalkingDistanceMeters(Number(e.target.value))}
                      placeholder="Walk (m)"
                      className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
                <textarea
                  required
                  rows={2}
                  value={entranceInstructions}
                  onChange={(e) => setEntranceInstructions(e.target.value)}
                  placeholder="Entrance instructions from nearest junction..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    value={operatingSchedule}
                    onChange={(e) => setOperatingSchedule(e.target.value)}
                    placeholder="Operating Schedule"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2"
                  />
                  <input
                    value={parkingRules}
                    onChange={(e) => setParkingRules(e.target.value)}
                    placeholder="Parking Rules"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2"
                  />
                  <input
                    value={restrictions}
                    onChange={(e) => setRestrictions(e.target.value)}
                    placeholder="Restrictions"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">
                      Bay Length (mm)
                    </label>
                    <input
                      type="number"
                      min={2000}
                      max={10000}
                      value={bayLengthMm}
                      onChange={(e) => setBayLengthMm(Number(e.target.value))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">
                      Bay Width (mm)
                    </label>
                    <input
                      type="number"
                      min={1200}
                      max={5000}
                      value={bayWidthMm}
                      onChange={(e) => setBayWidthMm(Number(e.target.value))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">
                      Side-Lane Passing Width (mm)
                    </label>
                    <input
                      type="number"
                      min={1800}
                      max={12000}
                      value={laneWidthMm}
                      onChange={(e) => setLaneWidthMm(Number(e.target.value))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={allowCar} onChange={(e) => setAllowCar(e.target.checked)} /> Car
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={allowTwoWheeler} onChange={(e) => setAllowTwoWheeler(e.target.checked)} /> Two-wheeler
                    </label>
                    <label className="flex items-center gap-1.5 text-sky-900 font-medium">
                      <input
                        type="checkbox"
                        checked={hasSensor && sensorsByArea[zoneArea] < 3}
                        disabled={sensorsByArea[zoneArea] >= 3}
                        onChange={(e) => setHasSensor(e.target.checked)}
                      />
                      <span>
                        Install Live Sensor ({sensorsByArea[zoneArea]}/3 used in {zoneArea})
                      </span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
                    >
                      Create Zone
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="px-5 py-3 border-b border-stone-100 flex flex-wrap gap-3">
              <input
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Filter zones by name or street..."
                className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
              />
              <select
                value={zoneStatusFilter}
                onChange={(e) => setZoneStatusFilter(e.target.value as ApprovalStatus | 'ALL')}
                className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
              >
                <option value="ALL">All Approval States</option>
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending Verification</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            {filteredZones.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                No parking zones match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FFF9F4] text-stone-600 border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Zone</th>
                      <th className="py-3 px-4 font-semibold">Area &amp; Telemetry</th>
                      <th className="py-3 px-4 font-semibold">Capacity &amp; Bay</th>
                      <th className="py-3 px-4 font-semibold">Authority Ref</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Workflow Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredZones.map((z) => (
                      <tr key={z.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 font-semibold text-[#242424]">
                            <span>{z.name}</span>
                            <DemoBadge isDemo={z.isDemo} />
                          </div>
                          <p className="text-[11px] text-stone-500">{z.sideLane}</p>
                        </td>
                        <td className="py-3 px-4 text-stone-600">
                          <p>{z.area}</p>
                          {z.hasSensor ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-800">
                              <Radio className="w-3 h-3 text-sky-600" /> {z.sensorId || 'SENSOR'}
                            </span>
                          ) : (
                            <span className="text-[10px] text-stone-400">Field Survey Only</span>
                          )}
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          <p className="font-medium">{z.approvedCapacity} bays</p>
                          <p className="text-[10px] font-mono text-stone-500">
                            {z.bayLengthMm}×{z.bayWidthMm} · L {z.laneWidthMm}mm
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-stone-600">
                          {z.authorityReference || 'Pending'}
                        </td>
                        <td className="py-3 px-4">
                          <ApprovalIndicator status={z.approvalStatus} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {z.approvalStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => updateZoneStatus(z.id, 'APPROVED')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {z.approvalStatus === 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => updateZoneStatus(z.id, 'SUSPENDED')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-semibold hover:bg-amber-100"
                            >
                              <Ban className="w-3 h-3" /> Suspend
                            </button>
                          )}
                          {z.approvalStatus === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => updateZoneStatus(z.id, 'REJECTED')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-300 bg-rose-50 text-rose-900 text-[11px] font-semibold hover:bg-rose-100"
                            >
                              <X className="w-3 h-3" /> Reject
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* REPORTS & MERCHANTS MODERATION */}
        {(section === 'overview' || section === 'reports') && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200">
                <h2 className="font-display text-lg text-[#242424]">Report Moderation ({reports.length})</h2>
              </div>
              {reports.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">No reports to moderate.</div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {reports.map((rep) => (
                    <div key={rep.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#C95712]">
                            {rep.reportType.replace(/_/g, ' ')}
                          </span>
                          <DemoBadge isDemo={rep.isDemo} />
                        </div>
                        <span className="font-mono font-semibold">{rep.moderationStatus}</span>
                      </div>
                      <p className="font-medium text-[#242424]">{rep.zoneName}</p>
                      <p className="text-stone-600">{rep.notes}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          value={modNotesById[rep.id] ?? rep.moderatorNotes}
                          onChange={(e) =>
                            setModNotesById((prev) => ({ ...prev, [rep.id]: e.target.value }))
                          }
                          placeholder="Moderator note..."
                          className="flex-1 min-w-[140px] rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                        />
                        {(['ACKNOWLEDGED', 'RESOLVED', 'DISMISSED'] as ModerationStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              moderateReport(rep.id, st, modNotesById[rep.id] ?? rep.moderatorNotes)
                            }
                            className="px-2.5 py-1 rounded-lg border border-stone-300 text-[11px] font-semibold hover:bg-stone-50"
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200">
                <h2 className="font-display text-lg text-[#242424]">Merchant Approval Queue ({merchants.length})</h2>
              </div>
              {merchants.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">No merchant submissions yet.</div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {merchants.map((m) => (
                    <div key={m.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[#242424]">
                          <span>{m.businessName}</span>
                          <DemoBadge isDemo={m.isDemo} />
                        </div>
                        <span className="font-mono font-semibold">{m.approvalStatus}</span>
                      </div>
                      <p className="text-stone-600">{m.area} · {m.streetAddress}</p>
                      <p className="text-stone-500">{m.deliveryRestrictions}</p>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => reviewMerchant(m.id, 'APPROVED')}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewMerchant(m.id, 'REJECTED')}
                          className="px-3 py-1 rounded-lg border border-rose-300 bg-rose-50 text-rose-900 text-[11px] font-semibold hover:bg-rose-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* USERS, ROLES & SYSTEM SETTINGS */}
        {section === 'users' && (
          <div className="space-y-6">
            <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200">
                <h2 className="font-display text-lg text-[#242424]">User &amp; Role Management</h2>
                <p className="text-xs text-stone-500">
                  Assign Driver, Resident, Merchant, or Field Verifier roles. Super Administrators can also manage Admin accounts.
                </p>
              </div>
              {allUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">
                  Sign in with a verified Administrator account to manage registered Firestore users.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF9F4] text-stone-600 border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">User</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold">Current Role</th>
                        <th className="py-3 px-4 font-semibold text-right">Assign Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {allUsers.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-3 px-4 font-semibold text-[#242424]">{u.displayName}</td>
                          <td className="py-3 px-4 text-stone-600">{u.email || '—'}</td>
                          <td className="py-3 px-4 font-mono">{u.role}</td>
                          <td className="py-3 px-4 text-right">
                            <select
                              value={u.role}
                              onChange={(e) => assignUserRole(u.uid, e.target.value as UserRole)}
                              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs"
                            >
                              <option value="driver">driver</option>
                              <option value="resident">resident</option>
                              <option value="merchant">merchant</option>
                              <option value="verifier">verifier</option>
                              {effectiveRole === 'super_admin' && (
                                <>
                                  <option value="admin">admin</option>
                                  <option value="super_admin">super_admin</option>
                                </>
                              )}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* System Settings */}
            <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg text-[#242424]">System-Wide Settings</h2>
                  <p className="text-xs text-stone-500">
                    Managed by Super Administrators. Controls Demo vs Production database visibility and availability engine thresholds.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <label className="p-3.5 rounded-xl border border-stone-200 flex items-center justify-between gap-2">
                  <span className="font-semibold">Production Mode</span>
                  <input
                    type="checkbox"
                    checked={productionMode}
                    onChange={(e) => updateGlobalSettings({ productionMode: e.target.checked })}
                    className="w-4 h-4 accent-[#F47A20]"
                  />
                </label>
                <label className="p-3.5 rounded-xl border border-stone-200 flex items-center justify-between gap-2">
                  <span className="font-semibold">Merchant Offers</span>
                  <input
                    type="checkbox"
                    checked={settings.offersEnabled}
                    onChange={(e) => updateGlobalSettings({ offersEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#F47A20]"
                  />
                </label>
                <div className="p-3.5 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-semibold block">Stale Reminder (min)</span>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={settings.staleMinutes}
                    onChange={(e) => updateGlobalSettings({ staleMinutes: Number(e.target.value) })}
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1 tabular-nums"
                  />
                </div>
                <div className="p-3.5 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-semibold block">Observation Expiry (hrs)</span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={settings.observationMaxHours}
                    onChange={(e) =>
                      updateGlobalSettings({ observationMaxHours: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1 tabular-nums"
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ANALYTICS & AUDIT LOG */}
        {(section === 'overview' || section === 'analytics') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg text-[#242424]">
                  Collected Activity Analytics
                </h2>
                {!productionMode && (
                  <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 font-mono text-[10px]">
                    [SIMULATED DEMO ANALYTICS]
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500">
                Metrics strictly derived from recorded searches, zone views, sessions, reports, and verifications. No fabricated traffic or time-saved claims.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    label: 'Parking Searches',
                    count: analyticsEvents.filter((e) => e.eventType === 'SEARCH').length,
                  },
                  {
                    label: 'Zone Page Views',
                    count: analyticsEvents.filter((e) => e.eventType === 'ZONE_VIEW').length,
                  },
                  {
                    label: 'Sessions Started',
                    count: analyticsEvents.filter((e) => e.eventType === 'SESSION_START').length + sessions.length,
                  },
                  {
                    label: 'Reports Submitted',
                    count: reports.length,
                  },
                  {
                    label: 'Field Verifications',
                    count: verifications.length,
                  },
                  {
                    label: 'Approved Zones',
                    count: kpis.approvedZones,
                  },
                ].map((m) => (
                  <div key={m.label} className="p-3 rounded-xl bg-[#FFF9F4] border border-stone-200">
                    <p className="text-stone-500">{m.label}</p>
                    <p className="font-display text-xl text-[#242424] tabular-nums mt-1">
                      {m.count}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
                <h2 className="font-display text-lg text-[#242424]">Administrative Audit Log</h2>
                <span className="text-xs text-stone-500 tabular-nums">{auditLogs.length} entries</span>
              </div>
              {auditLogs.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">
                  Administrative actions on live Firestore records appear here with actor email and timestamp.
                </div>
              ) : (
                <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-3.5 text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#C95712]">{log.action}</span>
                        <span className="text-[11px] text-stone-400 tabular-nums">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-stone-700">{log.details}</p>
                      <p className="text-[11px] text-stone-500">By {log.actorEmail}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
