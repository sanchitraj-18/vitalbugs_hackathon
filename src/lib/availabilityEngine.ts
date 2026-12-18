import {
  AvailabilityAssessment,
  ParkingReport,
  ParkingSession,
  ParkingZone,
} from '../types/parkwise';

export function formatRelativeTime(timestampMs: number | null | undefined, nowMs = Date.now()): string {
  if (!timestampMs) return 'Not verified yet';
  const diffSec = Math.max(0, Math.round((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ${diffMin % 60}m ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function calculateZoneAvailability(
  zone: ParkingZone,
  sessions: ParkingSession[],
  reports: ParkingReport[],
  observationMaxHours = 4,
  nowMs = Date.now()
): AvailabilityAssessment {
  const zoneSessions = sessions.filter((s) => s.zoneId === zone.id && s.status !== 'ENDED');
  const activeSessionCount = zoneSessions.filter((s) => s.status === 'ACTIVE').length;
  const staleSessionCount = zoneSessions.filter((s) => s.status === 'STALE').length;

  const twoHoursAgo = nowMs - 2 * 60 * 60 * 1000;
  const recentReports = reports.filter(
    (r) =>
      r.zoneId === zone.id &&
      r.moderationStatus !== 'DISMISSED' &&
      r.moderationStatus !== 'RESOLVED' &&
      r.createdAt >= twoHoursAgo
  );

  const fullReports = recentReports.filter((r) => r.reportType === 'SPACE_OCCUPIED');
  const accessBlockedReports = recentReports.filter(
    (r) => r.reportType === 'ACCESS_BLOCKED' || r.reportType === 'COULD_NOT_ENTER'
  );

  const sensorLive =
    zone.hasSensor &&
    zone.sensorStatus === 'ONLINE' &&
    typeof zone.sensorFreeBays === 'number' &&
    zone.sensorUpdatedAt &&
    nowMs - zone.sensorUpdatedAt <= 10 * 60 * 1000;

  const verifiedTimestamp = sensorLive
    ? zone.sensorUpdatedAt
    : zone.verifierObservedAt || zone.lastVerifiedAt || null;
  const maxAgeMs = observationMaxHours * 60 * 60 * 1000;
  const isStaleObservation = !sensorLive && (!verifiedTimestamp || nowMs - verifiedTimestamp > maxAgeMs);
  const lastVerifiedLabel = formatRelativeTime(verifiedTimestamp, nowMs);

  if (zone.approvalStatus !== 'APPROVED') {
    return {
      status: 'UNKNOWN',
      estimatedFree: null,
      reliabilityTier: 'LOW CONFIDENCE',
      isSensorBacked: false,
      confidenceLabel: 'Unapproved zone',
      explanation: 'Zone is not currently authority-approved for public parking.',
      lastVerifiedLabel,
      isStaleObservation: true,
      hasConflict: false,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  if (accessBlockedReports.length > 0) {
    return {
      status: 'REPORTED FULL',
      estimatedFree: 0,
      reliabilityTier: sensorLive ? 'HIGHLY RELIABLE' : 'VERIFIED',
      isSensorBacked: Boolean(sensorLive),
      confidenceLabel: 'Access / entry issue reported',
      explanation: `${accessBlockedReports.length} recent access or entry blockage report(s) flagged. Availability downgraded conservatively.`,
      lastVerifiedLabel,
      isStaleObservation,
      hasConflict: true,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  // Real-time hardware sensor lane (3 high-traffic lanes per Nagpur pilot area)
  if (sensorLive && typeof zone.sensorFreeBays === 'number') {
    const sensorCount = Math.max(0, Math.min(zone.approvedCapacity, zone.sensorFreeBays));
    const conservativeFree = Math.max(
      0,
      Math.min(zone.approvedCapacity, sensorCount - staleSessionCount)
    );
    const ratio = conservativeFree / Math.max(1, zone.approvedCapacity);

    if (conservativeFree === 0) {
      return {
        status: 'REPORTED FULL',
        estimatedFree: 0,
        reliabilityTier: 'HIGHLY RELIABLE',
        isSensorBacked: true,
        confidenceLabel: `Live Sensor ${zone.sensorId || ''} · Highly Reliable`,
        explanation: `Real-time bay sensor (${zone.sensorId}) detects 0 open bays on this busy lane.`,
        lastVerifiedLabel,
        isStaleObservation: false,
        hasConflict: false,
        activeSessionCount,
        staleSessionCount,
        recentIssueCount: recentReports.length,
      };
    }

    if (ratio <= 0.2 || conservativeFree <= 3) {
      return {
        status: 'LIMITED',
        estimatedFree: conservativeFree,
        reliabilityTier: 'HIGHLY RELIABLE',
        isSensorBacked: true,
        confidenceLabel: `Live Sensor ${zone.sensorId || ''} · Highly Reliable`,
        explanation: `Real-time lane sensor (${zone.sensorId}) reports ${conservativeFree} open bay(s) out of ${zone.approvedCapacity} (Updated ${lastVerifiedLabel}).`,
        lastVerifiedLabel,
        isStaleObservation: false,
        hasConflict: false,
        activeSessionCount,
        staleSessionCount,
        recentIssueCount: recentReports.length,
      };
    }

    return {
      status: 'LIKELY AVAILABLE',
      estimatedFree: conservativeFree,
      reliabilityTier: 'HIGHLY RELIABLE',
      isSensorBacked: true,
      confidenceLabel: `Live Sensor ${zone.sensorId || ''} · Highly Reliable`,
      explanation: `Real-time occupancy sensor (${zone.sensorId}) confirms ~${conservativeFree} of ${zone.approvedCapacity} bays free (Updated ${lastVerifiedLabel}).`,
      lastVerifiedLabel,
      isStaleObservation: false,
      hasConflict: false,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  if (isStaleObservation || zone.verifierEstimatedFree < 0) {
    return {
      status: 'UNKNOWN',
      estimatedFree: null,
      reliabilityTier: 'LOW CONFIDENCE',
      isSensorBacked: false,
      confidenceLabel: 'Insufficient recent evidence (No sensor)',
      explanation: verifiedTimestamp
        ? `Non-sensor lane: last field observation is older than ${observationMaxHours} hours. Never presented as available.`
        : 'No verified field observation recorded yet.',
      lastVerifiedLabel,
      isStaleObservation: true,
      hasConflict: recentReports.length > 0,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  // Non-sensor conservative calculation:
  const baseObserved = Math.min(zone.approvedCapacity, Math.max(0, zone.verifierEstimatedFree));
  const reportPenalty = fullReports.length * 2;
  const rawFree = baseObserved - activeSessionCount - staleSessionCount - reportPenalty;
  const estimatedFree = Math.max(0, Math.min(zone.approvedCapacity, rawFree));

  const hasConflict =
    zone.hasConflictingReports ||
    (baseObserved > 3 && (fullReports.length > 0 || recentReports.length > 0));

  if (fullReports.length >= 2 || estimatedFree === 0) {
    return {
      status: 'REPORTED FULL',
      estimatedFree: 0,
      reliabilityTier: 'VERIFIED',
      isSensorBacked: false,
      confidenceLabel: fullReports.length >= 2 ? 'Reported full by drivers' : 'At estimated capacity',
      explanation:
        fullReports.length >= 2
          ? `${fullReports.length} recent Space Occupied reports lowered availability to full.`
          : 'Active/stale sessions and recent observations indicate no free capacity.',
      lastVerifiedLabel,
      isStaleObservation: false,
      hasConflict,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  const ratio = estimatedFree / Math.max(1, zone.approvedCapacity);
  if (ratio <= 0.25 || estimatedFree <= 3 || hasConflict) {
    return {
      status: 'LIMITED',
      estimatedFree,
      reliabilityTier: 'VERIFIED',
      isSensorBacked: false,
      confidenceLabel: hasConflict ? 'Conflicting evidence — limited' : 'Field-verified · Limited spaces',
      explanation: hasConflict
        ? 'Recent driver reports conflict with earlier field observation; displayed conservatively as Limited.'
        : `Estimated ${estimatedFree} of ${zone.approvedCapacity} approved bays free (${staleSessionCount} stale session(s) retained conservatively).`,
      lastVerifiedLabel,
      isStaleObservation: false,
      hasConflict,
      activeSessionCount,
      staleSessionCount,
      recentIssueCount: recentReports.length,
    };
  }

  return {
    status: 'LIKELY AVAILABLE',
    estimatedFree,
    reliabilityTier: 'VERIFIED',
    isSensorBacked: false,
    confidenceLabel: 'Field-verified within 4 hours',
    explanation: `Conservative estimate: ~${estimatedFree} of ${zone.approvedCapacity} approved spaces based on field check and ${activeSessionCount + staleSessionCount} tracked session(s).`,
    lastVerifiedLabel,
    isStaleObservation: false,
    hasConflict: false,
    activeSessionCount,
    staleSessionCount,
    recentIssueCount: recentReports.length,
  };
}
