export type UserRole =
  | 'guest'
  | 'driver'
  | 'resident'
  | 'merchant'
  | 'verifier'
  | 'admin'
  | 'super_admin';

export type VehicleType = 'car' | 'two_wheeler';

export type PilotArea = 'Sitabuldi' | 'Dharampeth' | 'Sadar';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type AvailabilityStatus =
  | 'LIKELY AVAILABLE'
  | 'LIMITED'
  | 'REPORTED FULL'
  | 'UNKNOWN';

export type ReliabilityTier = 'HIGHLY RELIABLE' | 'VERIFIED' | 'LOW CONFIDENCE';

export type LanguageCode = 'en' | 'hi' | 'mr';

export type ReportType =
  | 'SPACE_OCCUPIED'
  | 'ACCESS_BLOCKED'
  | 'COULD_NOT_ENTER'
  | 'INCORRECT_INFO'
  | 'MISSING_SIGNAGE'
  | 'RESIDENT_COMPLAINT'
  | 'OTHER';

export type ModerationStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'DISMISSED';

export type SessionStatus = 'ACTIVE' | 'STALE' | 'ENDED';

export interface CarModel {
  id: string;
  brand: string;
  model: string;
  category: 'Hatchback' | 'Compact Sedan' | 'Sedan' | 'Compact SUV' | 'SUV / MPV';
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  turningRadiusM: number;
}

export type FitStatus = '100% FIT' | 'TIGHT FIT' | 'DOES NOT FIT';

export interface FitCheckResult {
  status: FitStatus;
  fits100Percent: boolean;
  lengthMarginMm: number;
  widthMarginMm: number;
  laneMarginMm: number;
  summary: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  preferredLanguage: LanguageCode;
  vehicleType: VehicleType;
  carModelId?: string;
  isDemoUser?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface ParkingZone {
  id: string;
  name: string;
  area: PilotArea;
  sideLane: string;
  nearbyMainRoad: string;
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
  entranceLat: number;
  entranceLng: number;
  entranceInstructions: string;
  walkingDistanceMeters: number;
  vehicleTypes: VehicleType[];
  approvedCapacity: number;
  bayLengthMm: number;
  bayWidthMm: number;
  laneWidthMm: number;
  hasSensor: boolean;
  sensorId?: string;
  sensorStatus?: 'ONLINE' | 'OFFLINE';
  sensorFreeBays?: number;
  sensorUpdatedAt?: number | null;
  operatingSchedule: string;
  parkingRules: string;
  restrictions: string;
  approvalStatus: ApprovalStatus;
  authorityReference: string;
  approvedBy: string;
  approvedAt?: number | null;
  lastVerifiedAt?: number | null;
  lastVerifiedBy: string;
  verifierEstimatedFree: number;
  verifierObservedAt?: number | null;
  hasConflictingReports: boolean;
  isDemo: boolean;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface AvailabilityAssessment {
  status: AvailabilityStatus;
  estimatedFree: number | null;
  reliabilityTier: ReliabilityTier;
  isSensorBacked: boolean;
  confidenceLabel: string;
  explanation: string;
  lastVerifiedLabel: string;
  isStaleObservation: boolean;
  hasConflict: boolean;
  activeSessionCount: number;
  staleSessionCount: number;
  recentIssueCount: number;
}

export interface ParkingSession {
  id: string;
  userId: string;
  zoneId: string;
  zoneName: string;
  vehicleType: VehicleType;
  status: SessionStatus;
  reminderAcked: boolean;
  startedAt: number;
  lastConfirmedAt: number;
  endedAt?: number | null;
  updatedAt: number;
  isDemo?: boolean;
}

export interface ParkingReport {
  id: string;
  userId: string;
  userRole: UserRole;
  zoneId: string;
  zoneName: string;
  reportType: ReportType;
  notes: string;
  photoUrl: string;
  moderationStatus: ModerationStatus;
  moderatedBy: string;
  moderatorNotes: string;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface FieldVerification {
  id: string;
  zoneId: string;
  zoneName: string;
  verifierId: string;
  verifierName: string;
  observedCapacity: number;
  observedAvailable: number;
  entranceNotes: string;
  signagePresent: boolean;
  photoUrl: string;
  notes: string;
  createdAt: number;
  isDemo?: boolean;
}

export interface MerchantProfile {
  id: string;
  ownerId: string;
  businessName: string;
  area: PilotArea;
  streetAddress: string;
  deliveryRestrictions: string;
  parkingRequestNotes: string;
  offerTitle: string;
  offerDetails: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy: string;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: number;
}

export interface AnalyticsEvent {
  id: string;
  eventType:
    | 'SEARCH'
    | 'ZONE_VIEW'
    | 'SESSION_START'
    | 'REPORT_SUBMIT'
    | 'VERIFICATION_SUBMIT'
    | 'ZONE_APPROVAL';
  area: string;
  zoneId: string;
  userId: string;
  createdAt: number;
  isDemo?: boolean;
}

export interface SystemSettings {
  productionMode: boolean;
  offersEnabled: boolean;
  staleMinutes: number;
  observationMaxHours: number;
  updatedBy: string;
  updatedAt: number;
}
