import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
  testConnection,
  tsToMillis,
} from '../lib/firebase';
import {
  DEMO_ANALYTICS_EVENTS,
  DEMO_MERCHANTS,
  DEMO_PARKING_ZONES,
  DEMO_REPORTS,
  DEMO_SESSIONS,
  DEMO_VERIFICATIONS,
} from '../data/demoData';
import { calculateZoneAvailability } from '../lib/availabilityEngine';
import { checkCarFit, INDIAN_CAR_MODELS } from '../data/carModels';
import {
  AnalyticsEvent,
  ApprovalStatus,
  AuditLog,
  AvailabilityAssessment,
  CarModel,
  FieldVerification,
  FitCheckResult,
  LanguageCode,
  MerchantProfile,
  ModerationStatus,
  ParkingReport,
  ParkingSession,
  ParkingZone,
  PilotArea,
  ReportType,
  SystemSettings,
  UserProfile,
  UserRole,
  VehicleType,
} from '../types/parkwise';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface ParkwiseContextValue {
  authReady: boolean;
  firebaseConnected: boolean;
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  effectiveRole: UserRole;
  isDemoUser: boolean;
  productionMode: boolean;
  settings: SystemSettings;
  language: LanguageCode;
  reducedMotion: boolean;
  vehicleType: VehicleType;
  selectedCarModelId: string;
  selectedCarModel: CarModel;
  recentSearches: string[];
  zones: ParkingZone[];
  sessions: ParkingSession[];
  reports: ParkingReport[];
  verifications: FieldVerification[];
  merchants: MerchantProfile[];
  auditLogs: AuditLog[];
  analyticsEvents: AnalyticsEvent[];
  allUsers: UserProfile[];
  loadingData: boolean;
  actionBanner: { type: 'success' | 'error' | 'info'; message: string } | null;
  clearActionBanner: () => void;
  setLanguage: (lang: LanguageCode) => void;
  setReducedMotion: (val: boolean) => void;
  setVehicleType: (vt: VehicleType) => void;
  setSelectedCarModelId: (modelId: string) => void;
  addRecentSearch: (term: string) => void;
  toggleProductionMode: (prod: boolean) => Promise<void>;
  updateGlobalSettings: (partial: Partial<SystemSettings>) => Promise<void>;
  signInWithGoogle: (requestedRole?: 'driver' | 'resident' | 'merchant') => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  getZoneAvailability: (zone: ParkingZone) => AvailabilityAssessment;
  getCarFitForZone: (zone: ParkingZone, overrideCar?: CarModel) => FitCheckResult;
  trackAnalytics: (
    eventType: AnalyticsEvent['eventType'],
    area: string,
    zoneId?: string
  ) => Promise<void>;
  startParkingSession: (zone: ParkingZone, vt: VehicleType) => Promise<ParkingSession | null>;
  confirmStillParked: (sessionId: string) => Promise<void>;
  markSessionStale: (sessionId: string) => Promise<void>;
  endParkingSession: (sessionId: string) => Promise<void>;
  submitReport: (input: {
    zoneId: string;
    zoneName: string;
    reportType: ReportType;
    notes: string;
    photoFile?: File | null;
  }) => Promise<boolean>;
  submitFieldVerification: (input: {
    zoneId: string;
    zoneName: string;
    observedCapacity: number;
    observedAvailable: number;
    entranceNotes: string;
    signagePresent: boolean;
    notes: string;
    photoFile?: File | null;
  }) => Promise<boolean>;
  saveMerchantProfile: (input: {
    id?: string;
    businessName: string;
    area: PilotArea;
    streetAddress: string;
    deliveryRestrictions: string;
    parkingRequestNotes: string;
    offerTitle: string;
    offerDetails: string;
  }) => Promise<boolean>;
  createZone: (
    input: Omit<
      ParkingZone,
      | 'id'
      | 'approvedBy'
      | 'approvedAt'
      | 'lastVerifiedAt'
      | 'lastVerifiedBy'
      | 'verifierEstimatedFree'
      | 'verifierObservedAt'
      | 'hasConflictingReports'
      | 'isDemo'
      | 'createdBy'
      | 'createdAt'
      | 'updatedAt'
    >
  ) => Promise<boolean>;
  updateZoneStatus: (
    zoneId: string,
    status: ApprovalStatus,
    authorityRef?: string
  ) => Promise<boolean>;
  editZoneDetails: (zoneId: string, updates: Partial<ParkingZone>) => Promise<boolean>;
  moderateReport: (
    reportId: string,
    status: ModerationStatus,
    moderatorNotes: string
  ) => Promise<boolean>;
  reviewMerchant: (
    merchantId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => Promise<boolean>;
  assignUserRole: (targetUid: string, newRole: UserRole) => Promise<boolean>;
  updateMyProfile: (updates: {
    displayName: string;
    phone?: string;
    preferredLanguage: LanguageCode;
    vehicleType: VehicleType;
    carModelId?: string;
  }) => Promise<boolean>;
}

const ParkwiseContext = createContext<ParkwiseContextValue | null>(null);

export function ParkwiseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [demoRole, setDemoRole] = useState<UserRole | null>(() => {
    const saved = localStorage.getItem('parkwise_demo_role');
    return saved ? (saved as UserRole) : null;
  });

  const [productionMode, setProductionMode] = useState<boolean>(() => {
    return localStorage.getItem('parkwise_prod_mode') === 'true';
  });

  const [settings, setSettings] = useState<SystemSettings>({
    productionMode: false,
    offersEnabled: true,
    staleMinutes: 30,
    observationMaxHours: 4,
    updatedBy: 'system',
    updatedAt: Date.now(),
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('parkwise_lang');
    return saved === 'hi' || saved === 'mr' ? saved : 'en';
  });

  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    const saved = localStorage.getItem('parkwise_reduced_motion');
    if (saved !== null) return saved === 'true';
    return typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });

  const [vehicleType, setVehicleTypeState] = useState<VehicleType>(() => {
    const saved = localStorage.getItem('parkwise_vehicle');
    return saved === 'two_wheeler' ? 'two_wheeler' : 'car';
  });

  const [selectedCarModelId, setSelectedCarModelIdState] = useState<string>(() => {
    const saved = localStorage.getItem('parkwise_car_model');
    return INDIAN_CAR_MODELS.some((m) => m.id === saved) && saved ? saved : 'maruti-swift';
  });

  const selectedCarModel = useMemo(
    () => INDIAN_CAR_MODELS.find((m) => m.id === selectedCarModelId) || INDIAN_CAR_MODELS[2],
    [selectedCarModelId]
  );

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('parkwise_recent_searches');
      return raw ? (JSON.parse(raw) as string[]) : ['Sitabuldi Main Road / Variety Square', 'Dharampeth Shopping Street'];
    } catch {
      return [];
    }
  });

  const [firestoreZones, setFirestoreZones] = useState<ParkingZone[]>([]);
  const [firestoreSessions, setFirestoreSessions] = useState<ParkingSession[]>([]);
  const [firestoreReports, setFirestoreReports] = useState<ParkingReport[]>([]);
  const [firestoreVerifications, setFirestoreVerifications] = useState<FieldVerification[]>([]);
  const [firestoreMerchants, setFirestoreMerchants] = useState<MerchantProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [firestoreAnalytics, setFirestoreAnalytics] = useState<AnalyticsEvent[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Local isolated demo state (only active when !productionMode)
  const [demoZones, setDemoZones] = useState<ParkingZone[]>(DEMO_PARKING_ZONES);
  const [demoSessions, setDemoSessions] = useState<ParkingSession[]>(DEMO_SESSIONS);
  const [demoReports, setDemoReports] = useState<ParkingReport[]>(DEMO_REPORTS);
  const [demoVerifications, setDemoVerifications] = useState<FieldVerification[]>(DEMO_VERIFICATIONS);
  const [demoMerchants, setDemoMerchants] = useState<MerchantProfile[]>(DEMO_MERCHANTS);
  const [demoAnalytics, setDemoAnalytics] = useState<AnalyticsEvent[]>(DEMO_ANALYTICS_EVENTS);

  const [loadingData, setLoadingData] = useState(true);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const clearActionBanner = useCallback(() => setActionBanner(null), []);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setActionBanner({ type, message });
  }, []);

  // Apply reduced-motion class to root element
  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
    localStorage.setItem('parkwise_reduced_motion', String(reducedMotion));
  }, [reducedMotion]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('parkwise_lang', lang);
  }, []);

  const setReducedMotion = useCallback((val: boolean) => {
    setReducedMotionState(val);
  }, []);

  const setVehicleType = useCallback((vt: VehicleType) => {
    setVehicleTypeState(vt);
    localStorage.setItem('parkwise_vehicle', vt);
  }, []);

  const setSelectedCarModelId = useCallback((modelId: string) => {
    if (!INDIAN_CAR_MODELS.some((m) => m.id === modelId)) return;
    setSelectedCarModelIdState(modelId);
    localStorage.setItem('parkwise_car_model', modelId);
  }, []);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item !== clean)].slice(0, 5);
      localStorage.setItem('parkwise_recent_searches', JSON.stringify(next));
      return next;
    });
  }, []);

  // Boot connection check & auth listener
  useEffect(() => {
    testConnection().then((ok) => setFirebaseConnected(ok));

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const pubRef = doc(db, 'users_public', user.uid);
          const privRef = doc(db, 'users_private', user.uid);
          const [pubSnap, privSnap] = await Promise.all([
            getDoc(pubRef),
            getDoc(privRef),
          ]);

          if (pubSnap.exists()) {
            const pubData = pubSnap.data();
            const privData = privSnap.exists() ? privSnap.data() : {};
            const carModelId =
              typeof pubData.carModelId === 'string' &&
              INDIAN_CAR_MODELS.some((m) => m.id === pubData.carModelId)
                ? pubData.carModelId
                : selectedCarModelId;

            const profile: UserProfile = {
              uid: user.uid,
              displayName: String(pubData.displayName || user.displayName || 'PARKWISE User'),
              email: String(privData.email || user.email || ''),
              phone: String(privData.phone || ''),
              role: (pubData.role as UserRole) || 'driver',
              preferredLanguage: (pubData.preferredLanguage as LanguageCode) || 'en',
              vehicleType: (pubData.vehicleType as VehicleType) || 'car',
              carModelId,
              isDemoUser: false,
              createdAt: tsToMillis(pubData.createdAt),
              updatedAt: tsToMillis(pubData.updatedAt),
            };
            setUserProfile(profile);
            setLanguageState(profile.preferredLanguage);
            setVehicleTypeState(profile.vehicleType);
            setSelectedCarModelIdState(carModelId);
          } else {
            const pendingRoleRaw = localStorage.getItem('parkwise_pending_role');
            const chosenRole: UserRole =
              user.email === BOOTSTRAP_SUPER_ADMIN_EMAIL && user.emailVerified
                ? 'super_admin'
                : pendingRoleRaw === 'resident' || pendingRoleRaw === 'merchant'
                ? pendingRoleRaw
                : 'driver';
            localStorage.removeItem('parkwise_pending_role');

            await Promise.all([
              setDoc(pubRef, {
                uid: user.uid,
                displayName: (user.displayName || 'PARKWISE User').slice(0, 100),
                role: chosenRole,
                preferredLanguage: language,
                vehicleType,
                carModelId: selectedCarModelId,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }),
              setDoc(privRef, {
                uid: user.uid,
                email: (user.email || 'user@parkwise.local').slice(0, 200),
                phone: '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }),
            ]);

            setUserProfile({
              uid: user.uid,
              displayName: user.displayName || 'PARKWISE User',
              email: user.email || '',
              phone: '',
              role: chosenRole,
              preferredLanguage: language,
              vehicleType,
              carModelId: selectedCarModelId,
              isDemoUser: false,
            });
          }
          setDemoRole(null);
          localStorage.removeItem('parkwise_demo_role');
        } catch (err) {
          console.error('Auth profile sync issue:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveRole: UserRole = useMemo(() => {
    if (userProfile) return userProfile.role;
    if (demoRole) return demoRole;
    return 'guest';
  }, [userProfile, demoRole]);

  const isDemoUser = !userProfile && demoRole !== null;

  const refreshData = useCallback(async () => {
    setLoadingData(true);
    try {
      // System settings
      try {
        const settingsSnap = await getDoc(doc(db, 'system_settings', 'global'));
        if (settingsSnap.exists()) {
          const sData = settingsSnap.data();
          setSettings({
            productionMode: Boolean(sData.productionMode),
            offersEnabled: Boolean(sData.offersEnabled ?? true),
            staleMinutes: Number(sData.staleMinutes ?? 30),
            observationMaxHours: Number(sData.observationMaxHours ?? 4),
            updatedBy: String(sData.updatedBy ?? 'system'),
            updatedAt: tsToMillis(sData.updatedAt),
          });
          if (localStorage.getItem('parkwise_prod_override') === null) {
            setProductionMode(Boolean(sData.productionMode));
          }
        }
      } catch {
        // Default settings remain active if global settings doc hasn't been created yet
      }

      // Zones: Admin & Verifier can read all statuses; Public/Driver/Guest query APPROVED only
      const isElevated = effectiveRole === 'admin' || effectiveRole === 'super_admin' || effectiveRole === 'verifier';
      const zonesQuery = isElevated && userProfile
        ? query(collection(db, 'parking_zones'), limit(100))
        : query(collection(db, 'parking_zones'), where('approvalStatus', '==', 'APPROVED'), limit(100));

      try {
        const zonesSnap = await getDocs(zonesQuery);
        const loadedZones: ParkingZone[] = zonesSnap.docs.map((d) => {
          const z = d.data();
          return {
            id: d.id,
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
            operatingSchedule: String(z.operatingSchedule || '08:00 AM – 10:00 PM'),
            parkingRules: String(z.parkingRules || ''),
            restrictions: String(z.restrictions || ''),
            approvalStatus: (z.approvalStatus as ApprovalStatus) || 'PENDING',
            authorityReference: String(z.authorityReference || ''),
            approvedBy: String(z.approvedBy || ''),
            approvedAt: z.approvedAt ? tsToMillis(z.approvedAt) : null,
            lastVerifiedAt: z.lastVerifiedAt ? tsToMillis(z.lastVerifiedAt) : null,
            lastVerifiedBy: String(z.lastVerifiedBy || ''),
            verifierEstimatedFree: Number(z.verifierEstimatedFree ?? -1),
            verifierObservedAt: z.verifierObservedAt ? tsToMillis(z.verifierObservedAt) : null,
            hasConflictingReports: Boolean(z.hasConflictingReports),
            isDemo: Boolean(z.isDemo),
            createdBy: String(z.createdBy || ''),
            createdAt: tsToMillis(z.createdAt),
            updatedAt: tsToMillis(z.updatedAt),
          };
        });
        setFirestoreZones(loadedZones);
      } catch (err) {
        console.warn('Zones read skipped/restricted:', err);
      }

      // Approved merchants for public display
      try {
        const merchQuery =
          userProfile && (effectiveRole === 'admin' || effectiveRole === 'super_admin')
            ? query(collection(db, 'merchants'), limit(50))
            : userProfile && effectiveRole === 'merchant'
            ? query(collection(db, 'merchants'), where('ownerId', '==', userProfile.uid), limit(20))
            : query(collection(db, 'merchants'), where('approvalStatus', '==', 'APPROVED'), limit(30));
        const mSnap = await getDocs(merchQuery);
        setFirestoreMerchants(
          mSnap.docs.map((d) => {
            const m = d.data();
            return {
              id: d.id,
              ownerId: String(m.ownerId || ''),
              businessName: String(m.businessName || ''),
              area: (m.area as PilotArea) || 'Sitabuldi',
              streetAddress: String(m.streetAddress || ''),
              deliveryRestrictions: String(m.deliveryRestrictions || ''),
              parkingRequestNotes: String(m.parkingRequestNotes || ''),
              offerTitle: String(m.offerTitle || ''),
              offerDetails: String(m.offerDetails || ''),
              approvalStatus: (m.approvalStatus as MerchantProfile['approvalStatus']) || 'PENDING',
              reviewedBy: String(m.reviewedBy || ''),
              createdAt: tsToMillis(m.createdAt),
              updatedAt: tsToMillis(m.updatedAt),
              isDemo: false,
            };
          })
        );
      } catch {
        // Ignore if none
      }

      if (userProfile) {
        // Sessions
        try {
          const sessQ =
            effectiveRole === 'admin' || effectiveRole === 'super_admin'
              ? query(collection(db, 'parking_sessions'), limit(100))
              : query(
                  collection(db, 'parking_sessions'),
                  where('userId', '==', userProfile.uid),
                  limit(50)
                );
          const sessSnap = await getDocs(sessQ);
          setFirestoreSessions(
            sessSnap.docs.map((d) => {
              const s = d.data();
              return {
                id: d.id,
                userId: String(s.userId || ''),
                zoneId: String(s.zoneId || ''),
                zoneName: String(s.zoneName || ''),
                vehicleType: (s.vehicleType as VehicleType) || 'car',
                status: (s.status as ParkingSession['status']) || 'ACTIVE',
                reminderAcked: Boolean(s.reminderAcked),
                startedAt: tsToMillis(s.startedAt),
                lastConfirmedAt: tsToMillis(s.lastConfirmedAt),
                endedAt: s.endedAt ? tsToMillis(s.endedAt) : null,
                updatedAt: tsToMillis(s.updatedAt),
                isDemo: false,
              };
            })
          );
        } catch (err) {
          console.warn('Sessions read error:', err);
        }

        // Reports
        try {
          const repQ =
            isElevated
              ? query(collection(db, 'parking_reports'), limit(100))
              : query(
                  collection(db, 'parking_reports'),
                  where('userId', '==', userProfile.uid),
                  limit(50)
                );
          const repSnap = await getDocs(repQ);
          setFirestoreReports(
            repSnap.docs.map((d) => {
              const r = d.data();
              return {
                id: d.id,
                userId: String(r.userId || ''),
                userRole: (r.userRole as UserRole) || 'driver',
                zoneId: String(r.zoneId || ''),
                zoneName: String(r.zoneName || ''),
                reportType: (r.reportType as ReportType) || 'OTHER',
                notes: String(r.notes || ''),
                photoUrl: String(r.photoUrl || ''),
                moderationStatus: (r.moderationStatus as ModerationStatus) || 'OPEN',
                moderatedBy: String(r.moderatedBy || ''),
                moderatorNotes: String(r.moderatorNotes || ''),
                createdAt: tsToMillis(r.createdAt),
                updatedAt: tsToMillis(r.updatedAt),
                isDemo: false,
              };
            })
          );
        } catch (err) {
          console.warn('Reports read error:', err);
        }

        // Verifier & Admin specific collections
        if (isElevated) {
          try {
            const verSnap = await getDocs(query(collection(db, 'field_verifications'), limit(100)));
            setFirestoreVerifications(
              verSnap.docs.map((d) => {
                const v = d.data();
                return {
                  id: d.id,
                  zoneId: String(v.zoneId || ''),
                  zoneName: String(v.zoneName || ''),
                  verifierId: String(v.verifierId || ''),
                  verifierName: String(v.verifierName || ''),
                  observedCapacity: Number(v.observedCapacity || 0),
                  observedAvailable: Number(v.observedAvailable || 0),
                  entranceNotes: String(v.entranceNotes || ''),
                  signagePresent: Boolean(v.signagePresent),
                  photoUrl: String(v.photoUrl || ''),
                  notes: String(v.notes || ''),
                  createdAt: tsToMillis(v.createdAt),
                  isDemo: false,
                };
              })
            );
          } catch {
            // Skip
          }
        }

        if (effectiveRole === 'admin' || effectiveRole === 'super_admin') {
          try {
            const [logsSnap, usersSnap, privSnap, analyticsSnap] = await Promise.all([
              getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(100))),
              getDocs(query(collection(db, 'users_public'), limit(100))),
              getDocs(query(collection(db, 'users_private'), limit(100))),
              getDocs(query(collection(db, 'analytics_events'), limit(200))),
            ]);

            setAuditLogs(
              logsSnap.docs.map((d) => {
                const l = d.data();
                return {
                  id: d.id,
                  actorId: String(l.actorId || ''),
                  actorEmail: String(l.actorEmail || ''),
                  action: String(l.action || ''),
                  targetType: String(l.targetType || ''),
                  targetId: String(l.targetId || ''),
                  details: String(l.details || ''),
                  createdAt: tsToMillis(l.createdAt),
                };
              })
            );

            const privByUid: Record<string, { email?: string; phone?: string }> = {};
            privSnap.docs.forEach((d) => {
              privByUid[d.id] = d.data() as { email?: string; phone?: string };
            });

            setAllUsers(
              usersSnap.docs.map((d) => {
                const u = d.data();
                return {
                  uid: d.id,
                  displayName: String(u.displayName || 'User'),
                  email: privByUid[d.id]?.email || '',
                  phone: privByUid[d.id]?.phone || '',
                  role: (u.role as UserRole) || 'driver',
                  preferredLanguage: (u.preferredLanguage as LanguageCode) || 'en',
                  vehicleType: (u.vehicleType as VehicleType) || 'car',
                  carModelId: typeof u.carModelId === 'string' ? u.carModelId : undefined,
                  createdAt: tsToMillis(u.createdAt),
                  updatedAt: tsToMillis(u.updatedAt),
                };
              })
            );

            setFirestoreAnalytics(
              analyticsSnap.docs.map((d) => {
                const e = d.data();
                return {
                  id: d.id,
                  eventType: e.eventType as AnalyticsEvent['eventType'],
                  area: String(e.area || ''),
                  zoneId: String(e.zoneId || ''),
                  userId: String(e.userId || ''),
                  createdAt: tsToMillis(e.createdAt),
                  isDemo: false,
                };
              })
            );
          } catch (err) {
            console.warn('Admin collections read warning:', err);
          }
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, [effectiveRole, userProfile]);

  useEffect(() => {
    if (authReady) {
      refreshData();
    }
  }, [authReady, refreshData]);

  // Combined datasets honoring Demo vs Production boundary strictly
  const zones = useMemo(() => {
    return productionMode ? firestoreZones : [...firestoreZones, ...demoZones];
  }, [productionMode, firestoreZones, demoZones]);

  const sessions = useMemo(() => {
    return productionMode ? firestoreSessions : [...firestoreSessions, ...demoSessions];
  }, [productionMode, firestoreSessions, demoSessions]);

  const reports = useMemo(() => {
    return productionMode ? firestoreReports : [...firestoreReports, ...demoReports];
  }, [productionMode, firestoreReports, demoReports]);

  const verifications = useMemo(() => {
    return productionMode ? firestoreVerifications : [...firestoreVerifications, ...demoVerifications];
  }, [productionMode, firestoreVerifications, demoVerifications]);

  const merchants = useMemo(() => {
    return productionMode ? firestoreMerchants : [...firestoreMerchants, ...demoMerchants];
  }, [productionMode, firestoreMerchants, demoMerchants]);

  const analyticsEvents = useMemo(() => {
    return productionMode ? firestoreAnalytics : [...firestoreAnalytics, ...demoAnalytics];
  }, [productionMode, firestoreAnalytics, demoAnalytics]);

  // Auto-mark active sessions as STALE if 30 mins elapse without confirmation
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const staleMs = settings.staleMinutes * 60 * 1000;
      setDemoSessions((prev) =>
        prev.map((s) =>
          s.status === 'ACTIVE' && now - s.lastConfirmedAt >= staleMs
            ? { ...s, status: 'STALE', updatedAt: now }
            : s
        )
      );
    }, 30000);
    return () => window.clearInterval(timer);
  }, [settings.staleMinutes]);

  // Real-time occupancy sensor telemetry simulation for the 3 busy sensor-equipped lanes per area
  useEffect(() => {
    if (productionMode) return;
    const sensorTimer = window.setInterval(() => {
      const now = Date.now();
      setDemoZones((prev) =>
        prev.map((z) => {
          if (!z.hasSensor || z.sensorStatus !== 'ONLINE' || z.approvalStatus !== 'APPROVED') {
            return z;
          }
          const currentFree = typeof z.sensorFreeBays === 'number' ? z.sensorFreeBays : Math.floor(z.approvedCapacity * 0.4);
          const stepRoll = Math.random();
          const delta = stepRoll < 0.35 ? -1 : stepRoll > 0.65 ? 1 : 0;
          const nextFree = Math.max(0, Math.min(z.approvedCapacity, currentFree + delta));
          return {
            ...z,
            sensorFreeBays: nextFree,
            sensorUpdatedAt: now,
          };
        })
      );
    }, 8000);
    return () => window.clearInterval(sensorTimer);
  }, [productionMode]);

  const getZoneAvailability = useCallback(
    (zone: ParkingZone) =>
      calculateZoneAvailability(zone, sessions, reports, settings.observationMaxHours),
    [sessions, reports, settings.observationMaxHours]
  );

  const getCarFitForZone = useCallback(
    (zone: ParkingZone, overrideCar?: CarModel) => checkCarFit(zone, overrideCar || selectedCarModel),
    [selectedCarModel]
  );

  const writeAuditLog = useCallback(
    async (action: string, targetType: string, targetId: string, details: string) => {
      if (!userProfile) return;
      const logId = makeId('log');
      const payload = {
        actorId: userProfile.uid,
        actorEmail: (userProfile.email || 'admin@parkwise.local').slice(0, 200),
        action: action.slice(0, 120),
        targetType: targetType.slice(0, 60),
        targetId: targetId.slice(0, 128),
        details: details.slice(0, 500),
        createdAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'audit_logs', logId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `audit_logs/${logId}`);
      }
    },
    [userProfile]
  );

  const trackAnalytics = useCallback(
    async (eventType: AnalyticsEvent['eventType'], area: string, zoneId = '') => {
      if (!productionMode && !userProfile) {
        setDemoAnalytics((prev) => [
          {
            id: makeId('da'),
            eventType,
            area,
            zoneId,
            userId: demoRole || 'guest',
            createdAt: Date.now(),
            isDemo: true,
          },
          ...prev,
        ]);
        return;
      }
      if (!userProfile) return;
      const evId = makeId('ev');
      try {
        await setDoc(doc(db, 'analytics_events', evId), {
          eventType,
          area: area.slice(0, 60),
          zoneId: zoneId.slice(0, 128),
          userId: userProfile.uid,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking analytics
      }
    },
    [productionMode, userProfile, demoRole]
  );

  const toggleProductionMode = useCallback(
    async (prod: boolean) => {
      setProductionMode(prod);
      localStorage.setItem('parkwise_prod_mode', String(prod));
      localStorage.setItem('parkwise_prod_override', '1');
      if (userProfile && (effectiveRole === 'admin' || effectiveRole === 'super_admin')) {
        try {
          const settingsRef = doc(db, 'system_settings', 'global');
          const snap = await getDoc(settingsRef);
          if (snap.exists()) {
            await updateDoc(settingsRef, {
              productionMode: prod,
              updatedBy: userProfile.uid,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(settingsRef, {
              productionMode: prod,
              offersEnabled: settings.offersEnabled,
              staleMinutes: settings.staleMinutes,
              observationMaxHours: settings.observationMaxHours,
              updatedBy: userProfile.uid,
              updatedAt: serverTimestamp(),
            });
          }
          await writeAuditLog('TOGGLE_MODE', 'system_settings', 'global', `Switched to ${prod ? 'Production' : 'Demo'} mode`);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'system_settings/global');
        }
      }
      notify('info', prod ? 'Switched to Production Mode (live verified database).' : 'Switched to Demo Mode (illustrative Nagpur sample data).');
    },
    [userProfile, effectiveRole, settings, writeAuditLog, notify]
  );

  const updateGlobalSettings = useCallback(
    async (partial: Partial<SystemSettings>) => {
      const merged: SystemSettings = {
        ...settings,
        ...partial,
        updatedBy: userProfile?.uid || 'demo-super-admin',
        updatedAt: Date.now(),
      };
      setSettings(merged);
      if (typeof partial.productionMode === 'boolean') {
        setProductionMode(partial.productionMode);
        localStorage.setItem('parkwise_prod_mode', String(partial.productionMode));
      }
      if (userProfile && effectiveRole === 'super_admin') {
        try {
          await setDoc(doc(db, 'system_settings', 'global'), {
            productionMode: merged.productionMode,
            offersEnabled: merged.offersEnabled,
            staleMinutes: merged.staleMinutes,
            observationMaxHours: merged.observationMaxHours,
            updatedBy: userProfile.uid,
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('UPDATE_SETTINGS', 'system_settings', 'global', `Updated global settings`);
          notify('success', 'System settings saved.');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'system_settings/global');
        }
      } else {
        notify('info', 'Demo settings updated for current preview session.');
      }
    },
    [settings, userProfile, effectiveRole, writeAuditLog, notify]
  );

  const signInWithGoogle = useCallback(
    async (requestedRole: 'driver' | 'resident' | 'merchant' = 'driver') => {
      localStorage.setItem('parkwise_pending_role', requestedRole);
      try {
        await signInWithPopup(auth, googleProvider);
        notify('success', 'Signed in with Google successfully.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
        notify('error', msg);
      }
    },
    [notify]
  );

  const enterDemoRole = useCallback(
    (role: UserRole) => {
      if (productionMode) {
        setProductionMode(false);
        localStorage.setItem('parkwise_prod_mode', 'false');
      }
      setDemoRole(role);
      localStorage.setItem('parkwise_demo_role', role);
      notify('info', `Demo Sandbox active as ${role.replace('_', ' ').toUpperCase()}.`);
    },
    [productionMode, notify]
  );

  const logout = useCallback(async () => {
    setDemoRole(null);
    localStorage.removeItem('parkwise_demo_role');
    if (firebaseUser) {
      await signOut(auth);
    }
    notify('info', 'Signed out.');
  }, [firebaseUser, notify]);

  const uploadValidatedPhoto = useCallback(
    async (file: File | null | undefined, folder: string): Promise<string> => {
      if (!file) return '';
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        throw new Error('Only JPEG, PNG, or WebP images are permitted.');
      }
      if (file.size > MAX_IMAGE_BYTES) {
        throw new Error('Image size must be 2 MB or smaller.');
      }
      if (!userProfile) {
        return 'demo-photo-attached';
      }
      const path = `${folder}/${userProfile.uid}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file, { contentType: file.type });
      return await getDownloadURL(storageRef);
    },
    [userProfile]
  );

  const startParkingSession = useCallback(
    async (zone: ParkingZone, vt: VehicleType): Promise<ParkingSession | null> => {
      if (zone.approvalStatus !== 'APPROVED') {
        notify('error', 'Cannot start a parking session on an unapproved zone.');
        return null;
      }
      const sessionId = makeId('sess');
      const now = Date.now();
      if (!zone.isDemo && userProfile) {
        try {
          await setDoc(doc(db, 'parking_sessions', sessionId), {
            userId: userProfile.uid,
            zoneId: zone.id,
            zoneName: zone.name.slice(0, 120),
            vehicleType: vt,
            status: 'ACTIVE',
            reminderAcked: false,
            startedAt: serverTimestamp(),
            lastConfirmedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await trackAnalytics('SESSION_START', zone.area, zone.id);
          await refreshData();
          notify('success', `Parking session started at ${zone.name}.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `parking_sessions/${sessionId}`);
        }
      } else {
        const demoSession: ParkingSession = {
          id: sessionId,
          userId: userProfile?.uid || demoRole || 'guest',
          zoneId: zone.id,
          zoneName: zone.name,
          vehicleType: vt,
          status: 'ACTIVE',
          reminderAcked: false,
          startedAt: now,
          lastConfirmedAt: now,
          endedAt: null,
          updatedAt: now,
          isDemo: true,
        };
        setDemoSessions((prev) => [demoSession, ...prev]);
        await trackAnalytics('SESSION_START', zone.area, zone.id);
        notify('success', `[DEMO] Parking session started at ${zone.name}.`);
        return demoSession;
      }
      return null;
    },
    [userProfile, demoRole, trackAnalytics, refreshData, notify]
  );

  const confirmStillParked = useCallback(
    async (sessionId: string) => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target || target.status === 'ENDED') return;
      if (!target.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_sessions', sessionId), {
            status: 'ACTIVE',
            reminderAcked: true,
            lastConfirmedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_sessions/${sessionId}`);
        }
      } else {
        const now = Date.now();
        setDemoSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? { ...s, status: 'ACTIVE', reminderAcked: true, lastConfirmedAt: now, updatedAt: now }
              : s
          )
        );
      }
      notify('success', 'Confirmed: Still parked. Timer refreshed.');
    },
    [sessions, userProfile, refreshData, notify]
  );

  const markSessionStale = useCallback(
    async (sessionId: string) => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target || target.status === 'ENDED') return;
      if (!target.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_sessions', sessionId), {
            status: 'STALE',
            updatedAt: serverTimestamp(),
          });
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_sessions/${sessionId}`);
        }
      } else {
        const now = Date.now();
        setDemoSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, status: 'STALE', updatedAt: now } : s))
        );
      }
      notify('info', 'Session marked STALE. Space remains occupied conservatively until you confirm departure.');
    },
    [sessions, userProfile, refreshData, notify]
  );

  const endParkingSession = useCallback(
    async (sessionId: string) => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target || target.status === 'ENDED') return;
      if (!target.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_sessions', sessionId), {
            status: 'ENDED',
            endedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_sessions/${sessionId}`);
        }
      } else {
        const now = Date.now();
        setDemoSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId ? { ...s, status: 'ENDED', endedAt: now, updatedAt: now } : s
          )
        );
      }
      notify('success', 'Parking session ended and saved to history.');
    },
    [sessions, userProfile, refreshData, notify]
  );

  const submitReport = useCallback(
    async (input: {
      zoneId: string;
      zoneName: string;
      reportType: ReportType;
      notes: string;
      photoFile?: File | null;
    }): Promise<boolean> => {
      try {
        const zone = zones.find((z) => z.id === input.zoneId);
        const photoUrl = await uploadValidatedPhoto(input.photoFile, 'reports');
        const repId = makeId('rep');
        const now = Date.now();

        if (zone && !zone.isDemo && userProfile) {
          await setDoc(doc(db, 'parking_reports', repId), {
            userId: userProfile.uid,
            userRole: effectiveRole,
            zoneId: input.zoneId,
            zoneName: input.zoneName.slice(0, 120),
            reportType: input.reportType,
            notes: input.notes.trim().slice(0, 600),
            photoUrl: photoUrl.slice(0, 500),
            moderationStatus: 'OPEN',
            moderatedBy: '',
            moderatorNotes: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await trackAnalytics('REPORT_SUBMIT', zone.area, zone.id);
          await refreshData();
        } else {
          const demoRep: ParkingReport = {
            id: repId,
            userId: userProfile?.uid || demoRole || 'guest',
            userRole: effectiveRole,
            zoneId: input.zoneId,
            zoneName: input.zoneName,
            reportType: input.reportType,
            notes: input.notes.trim().slice(0, 600),
            photoUrl,
            moderationStatus: 'OPEN',
            moderatedBy: '',
            moderatorNotes: '',
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          };
          setDemoReports((prev) => [demoRep, ...prev]);
          await trackAnalytics('REPORT_SUBMIT', zone?.area || 'Sitabuldi', input.zoneId);
        }
        notify('success', 'Report submitted for conservative review and moderation.');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to submit report.';
        notify('error', msg);
        return false;
      }
    },
    [zones, uploadValidatedPhoto, userProfile, effectiveRole, demoRole, trackAnalytics, refreshData, notify]
  );

  const submitFieldVerification = useCallback(
    async (input: {
      zoneId: string;
      zoneName: string;
      observedCapacity: number;
      observedAvailable: number;
      entranceNotes: string;
      signagePresent: boolean;
      notes: string;
      photoFile?: File | null;
    }): Promise<boolean> => {
      if (effectiveRole !== 'verifier' && effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Only assigned field verifiers or administrators can submit field surveys.');
        return false;
      }
      try {
        const zone = zones.find((z) => z.id === input.zoneId);
        if (!zone) return false;
        const clampedAvail = Math.max(0, Math.min(input.observedCapacity, input.observedAvailable));
        const photoUrl = await uploadValidatedPhoto(input.photoFile, 'verifications');
        const verId = makeId('ver');
        const now = Date.now();
        const verifierName = userProfile?.displayName || 'Demo Verifier [DEMO]';

        if (!zone.isDemo && userProfile) {
          await setDoc(doc(db, 'field_verifications', verId), {
            zoneId: zone.id,
            zoneName: zone.name.slice(0, 120),
            verifierId: userProfile.uid,
            verifierName: verifierName.slice(0, 100),
            observedCapacity: input.observedCapacity,
            observedAvailable: clampedAvail,
            entranceNotes: input.entranceNotes.trim().slice(0, 400),
            signagePresent: input.signagePresent,
            photoUrl: photoUrl.slice(0, 500),
            notes: input.notes.trim().slice(0, 600),
            createdAt: serverTimestamp(),
          });
          // Update observation fields ONLY (never approvalStatus!)
          await updateDoc(doc(db, 'parking_zones', zone.id), {
            verifierEstimatedFree: clampedAvail,
            verifierObservedAt: serverTimestamp(),
            lastVerifiedAt: serverTimestamp(),
            lastVerifiedBy: verifierName.slice(0, 128),
            entranceInstructions: input.entranceNotes.trim().slice(0, 400) || zone.entranceInstructions,
            updatedAt: serverTimestamp(),
          });
          await trackAnalytics('VERIFICATION_SUBMIT', zone.area, zone.id);
          await refreshData();
        } else {
          setDemoVerifications((prev) => [
            {
              id: verId,
              zoneId: zone.id,
              zoneName: zone.name,
              verifierId: userProfile?.uid || 'demo-verifier',
              verifierName,
              observedCapacity: input.observedCapacity,
              observedAvailable: clampedAvail,
              entranceNotes: input.entranceNotes.trim(),
              signagePresent: input.signagePresent,
              photoUrl,
              notes: input.notes.trim(),
              createdAt: now,
              isDemo: true,
            },
            ...prev,
          ]);
          setDemoZones((prev) =>
            prev.map((z) =>
              z.id === zone.id
                ? {
                    ...z,
                    verifierEstimatedFree: clampedAvail,
                    verifierObservedAt: now,
                    lastVerifiedAt: now,
                    lastVerifiedBy: verifierName,
                    entranceInstructions: input.entranceNotes.trim() || z.entranceInstructions,
                    updatedAt: now,
                  }
                : z
            )
          );
          await trackAnalytics('VERIFICATION_SUBMIT', zone.area, zone.id);
        }
        notify('success', 'Field survey evidence recorded. Approval status remains under Administrator authority.');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save field verification.';
        notify('error', msg);
        return false;
      }
    },
    [effectiveRole, zones, uploadValidatedPhoto, userProfile, trackAnalytics, refreshData, notify]
  );

  const saveMerchantProfile = useCallback(
    async (input: {
      id?: string;
      businessName: string;
      area: PilotArea;
      streetAddress: string;
      deliveryRestrictions: string;
      parkingRequestNotes: string;
      offerTitle: string;
      offerDetails: string;
    }): Promise<boolean> => {
      try {
        const merchId = input.id || makeId('merch');
        const now = Date.now();
        if (userProfile && productionMode) {
          const existing = firestoreMerchants.find((m) => m.id === merchId);
          if (existing) {
            await updateDoc(doc(db, 'merchants', merchId), {
              businessName: input.businessName.trim().slice(0, 120),
              area: input.area,
              streetAddress: input.streetAddress.trim().slice(0, 200),
              deliveryRestrictions: input.deliveryRestrictions.trim().slice(0, 400),
              parkingRequestNotes: input.parkingRequestNotes.trim().slice(0, 400),
              offerTitle: input.offerTitle.trim().slice(0, 120),
              offerDetails: input.offerDetails.trim().slice(0, 300),
              approvalStatus: 'PENDING',
              reviewedBy: '',
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'merchants', merchId), {
              ownerId: userProfile.uid,
              businessName: input.businessName.trim().slice(0, 120),
              area: input.area,
              streetAddress: input.streetAddress.trim().slice(0, 200),
              deliveryRestrictions: input.deliveryRestrictions.trim().slice(0, 400),
              parkingRequestNotes: input.parkingRequestNotes.trim().slice(0, 400),
              offerTitle: input.offerTitle.trim().slice(0, 120),
              offerDetails: input.offerDetails.trim().slice(0, 300),
              approvalStatus: 'PENDING',
              reviewedBy: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await refreshData();
        } else {
          setDemoMerchants((prev) => {
            const exists = prev.some((m) => m.id === merchId);
            const entry: MerchantProfile = {
              id: merchId,
              ownerId: userProfile?.uid || demoRole || 'demo-merchant',
              businessName: input.businessName.trim(),
              area: input.area,
              streetAddress: input.streetAddress.trim(),
              deliveryRestrictions: input.deliveryRestrictions.trim(),
              parkingRequestNotes: input.parkingRequestNotes.trim(),
              offerTitle: input.offerTitle.trim(),
              offerDetails: input.offerDetails.trim(),
              approvalStatus: 'PENDING',
              reviewedBy: '',
              createdAt: now,
              updatedAt: now,
              isDemo: true,
            };
            return exists ? prev.map((m) => (m.id === merchId ? entry : m)) : [entry, ...prev];
          });
        }
        notify('success', 'Merchant submission saved and queued for Administrator approval.');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save merchant profile.';
        notify('error', msg);
        return false;
      }
    },
    [userProfile, productionMode, firestoreMerchants, demoRole, refreshData, notify]
  );

  const createZone: ParkwiseContextValue['createZone'] = useCallback(
    async (input) => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Only administrators can create parking zones.');
        return false;
      }

      if (input.hasSensor) {
        const areaSensorCount = zones.filter((z) => z.area === input.area && z.hasSensor).length;
        if (areaSensorCount >= 3) {
          notify(
            'error',
            `${input.area} already uses all 3 allocated occupancy sensors (3/3). Disable the sensor option or assign it to a non-sensor lane.`
          );
          return false;
        }
      }

      const zoneId = makeId('zone');
      const now = Date.now();
      const assignedSensorId = input.hasSensor
        ? input.sensorId || `SEN-${input.area.slice(0, 3).toUpperCase()}-${String(Math.floor(10 + Math.random() * 89))}`
        : undefined;
      const initialSensorFree =
        input.hasSensor && typeof input.sensorFreeBays === 'number'
          ? input.sensorFreeBays
          : input.hasSensor
          ? Math.max(1, Math.round(input.approvedCapacity * 0.45))
          : undefined;

      if (userProfile) {
        try {
          const docPayload: Record<string, unknown> = {
            ...input,
            id: zoneId,
            approvedBy: input.approvalStatus === 'APPROVED' ? userProfile.uid : '',
            lastVerifiedBy: '',
            verifierEstimatedFree: -1,
            hasConflictingReports: false,
            isDemo: false,
            createdBy: userProfile.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            ...(input.approvalStatus === 'APPROVED' ? { approvedAt: serverTimestamp() } : {}),
          };
          if (input.hasSensor && assignedSensorId) {
            docPayload.sensorId = assignedSensorId;
            docPayload.sensorStatus = 'ONLINE';
            docPayload.sensorFreeBays = initialSensorFree;
            docPayload.sensorUpdatedAt = serverTimestamp();
          } else {
            delete docPayload.sensorId;
            delete docPayload.sensorStatus;
            delete docPayload.sensorFreeBays;
            delete docPayload.sensorUpdatedAt;
          }

          await setDoc(doc(db, 'parking_zones', zoneId), docPayload);
          await writeAuditLog('CREATE_ZONE', 'parking_zones', zoneId, `Created zone ${input.name} (${input.approvalStatus})`);
          await refreshData();
          notify('success', `Zone "${input.name}" created.`);
          return true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `parking_zones/${zoneId}`);
        }
      } else {
        setDemoZones((prev) => [
          {
            ...input,
            id: zoneId,
            name: input.name.startsWith('[DEMO]') ? input.name : `[DEMO] ${input.name}`,
            sensorId: assignedSensorId,
            sensorStatus: input.hasSensor ? 'ONLINE' : undefined,
            sensorFreeBays: initialSensorFree,
            sensorUpdatedAt: input.hasSensor ? now : null,
            approvedBy: input.approvalStatus === 'APPROVED' ? 'demo-admin' : '',
            approvedAt: input.approvalStatus === 'APPROVED' ? now : null,
            lastVerifiedAt: null,
            lastVerifiedBy: '',
            verifierEstimatedFree: -1,
            verifierObservedAt: null,
            hasConflictingReports: false,
            isDemo: true,
            createdBy: 'demo-admin',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        notify('success', `[DEMO] Zone "${input.name}" added.`);
        return true;
      }
      return false;
    },
    [effectiveRole, zones, userProfile, writeAuditLog, refreshData, notify]
  );

  const updateZoneStatus = useCallback(
    async (zoneId: string, status: ApprovalStatus, authorityRef?: string): Promise<boolean> => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Only administrators can change zone approval status.');
        return false;
      }
      const zone = zones.find((z) => z.id === zoneId);
      if (!zone) return false;
      if (!zone.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_zones', zoneId), {
            approvalStatus: status,
            ...(authorityRef !== undefined ? { authorityReference: authorityRef.slice(0, 160) } : {}),
            ...(status === 'APPROVED'
              ? { approvedBy: userProfile.uid, approvedAt: serverTimestamp() }
              : {}),
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('ZONE_STATUS', 'parking_zones', zoneId, `Set status to ${status} for ${zone.name}`);
          if (status === 'APPROVED') {
            await trackAnalytics('ZONE_APPROVAL', zone.area, zoneId);
          }
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_zones/${zoneId}`);
        }
      } else {
        const now = Date.now();
        setDemoZones((prev) =>
          prev.map((z) =>
            z.id === zoneId
              ? {
                  ...z,
                  approvalStatus: status,
                  authorityReference: authorityRef !== undefined ? authorityRef : z.authorityReference,
                  approvedBy: status === 'APPROVED' ? 'demo-admin' : z.approvedBy,
                  approvedAt: status === 'APPROVED' ? now : z.approvedAt,
                  updatedAt: now,
                }
              : z
          )
        );
      }
      notify('success', `Zone ${zone.name} updated to ${status}.`);
      return true;
    },
    [effectiveRole, zones, userProfile, writeAuditLog, trackAnalytics, refreshData, notify]
  );

  const editZoneDetails = useCallback(
    async (zoneId: string, updates: Partial<ParkingZone>): Promise<boolean> => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Unauthorized.');
        return false;
      }
      const zone = zones.find((z) => z.id === zoneId);
      if (!zone) return false;
      if (!zone.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_zones', zoneId), {
            ...updates,
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('EDIT_ZONE', 'parking_zones', zoneId, `Edited zone ${zone.name}`);
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_zones/${zoneId}`);
        }
      } else {
        setDemoZones((prev) =>
          prev.map((z) => (z.id === zoneId ? { ...z, ...updates, updatedAt: Date.now() } : z))
        );
      }
      notify('success', 'Zone details updated.');
      return true;
    },
    [effectiveRole, zones, userProfile, writeAuditLog, refreshData, notify]
  );

  const moderateReport = useCallback(
    async (reportId: string, status: ModerationStatus, moderatorNotes: string): Promise<boolean> => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Only administrators can moderate reports.');
        return false;
      }
      const rep = reports.find((r) => r.id === reportId);
      if (!rep) return false;
      if (!rep.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'parking_reports', reportId), {
            moderationStatus: status,
            moderatedBy: userProfile.uid,
            moderatorNotes: moderatorNotes.trim().slice(0, 400),
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('MODERATE_REPORT', 'parking_reports', reportId, `Status=${status}`);
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `parking_reports/${reportId}`);
        }
      } else {
        setDemoReports((prev) =>
          prev.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  moderationStatus: status,
                  moderatedBy: 'demo-admin',
                  moderatorNotes,
                  updatedAt: Date.now(),
                }
              : r
          )
        );
      }
      notify('success', `Report marked ${status}.`);
      return true;
    },
    [effectiveRole, reports, userProfile, writeAuditLog, refreshData, notify]
  );

  const reviewMerchant = useCallback(
    async (merchantId: string, status: 'APPROVED' | 'REJECTED'): Promise<boolean> => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Only administrators can review merchant submissions.');
        return false;
      }
      const m = merchants.find((item) => item.id === merchantId);
      if (!m) return false;
      if (!m.isDemo && userProfile) {
        try {
          await updateDoc(doc(db, 'merchants', merchantId), {
            approvalStatus: status,
            reviewedBy: userProfile.uid,
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('REVIEW_MERCHANT', 'merchants', merchantId, `Merchant ${m.businessName} ${status}`);
          await refreshData();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `merchants/${merchantId}`);
        }
      } else {
        setDemoMerchants((prev) =>
          prev.map((item) =>
            item.id === merchantId
              ? { ...item, approvalStatus: status, reviewedBy: 'demo-admin', updatedAt: Date.now() }
              : item
          )
        );
      }
      notify('success', `Merchant request ${status}.`);
      return true;
    },
    [effectiveRole, merchants, userProfile, writeAuditLog, refreshData, notify]
  );

  const assignUserRole = useCallback(
    async (targetUid: string, newRole: UserRole): Promise<boolean> => {
      if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
        notify('error', 'Insufficient permissions.');
        return false;
      }
      if ((newRole === 'admin' || newRole === 'super_admin') && effectiveRole !== 'super_admin') {
        notify('error', 'Only Super Administrators can assign Admin or Super Admin roles.');
        return false;
      }
      if (!userProfile) {
        notify('info', 'Role management writes require signing in as an Administrator.');
        return false;
      }
      try {
        await updateDoc(doc(db, 'users_public', targetUid), {
          role: newRole,
          updatedAt: serverTimestamp(),
        });
        if (newRole === 'admin' || newRole === 'super_admin') {
          await setDoc(doc(db, 'admins', targetUid), {
            uid: targetUid,
            role: newRole,
            assignedBy: userProfile.uid,
            createdAt: serverTimestamp(),
          });
          await deleteDoc(doc(db, 'verifiers', targetUid)).catch(() => undefined);
        } else if (newRole === 'verifier') {
          await setDoc(doc(db, 'verifiers', targetUid), {
            uid: targetUid,
            role: 'verifier',
            assignedBy: userProfile.uid,
            createdAt: serverTimestamp(),
          });
          if (effectiveRole === 'super_admin') {
            await deleteDoc(doc(db, 'admins', targetUid)).catch(() => undefined);
          }
        } else {
          await deleteDoc(doc(db, 'verifiers', targetUid)).catch(() => undefined);
          if (effectiveRole === 'super_admin' && targetUid !== userProfile.uid) {
            await deleteDoc(doc(db, 'admins', targetUid)).catch(() => undefined);
          }
        }
        await writeAuditLog('ASSIGN_ROLE', 'users_public', targetUid, `Assigned role ${newRole}`);
        await refreshData();
        notify('success', `User role updated to ${newRole}.`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users_public/${targetUid}`);
      }
      return false;
    },
    [effectiveRole, userProfile, writeAuditLog, refreshData, notify]
  );

  const updateMyProfile = useCallback(
    async (updates: {
      displayName: string;
      phone?: string;
      preferredLanguage: LanguageCode;
      vehicleType: VehicleType;
      carModelId?: string;
    }): Promise<boolean> => {
      setLanguage(updates.preferredLanguage);
      setVehicleType(updates.vehicleType);
      if (updates.carModelId) {
        setSelectedCarModelId(updates.carModelId);
      }
      if (!userProfile) {
        notify('success', 'Preferences saved locally.');
        return true;
      }
      try {
        await updateDoc(doc(db, 'users_public', userProfile.uid), {
          displayName: updates.displayName.trim().slice(0, 100),
          preferredLanguage: updates.preferredLanguage,
          vehicleType: updates.vehicleType,
          carModelId: (updates.carModelId || selectedCarModelId).slice(0, 64),
          updatedAt: serverTimestamp(),
        });
        if (updates.phone !== undefined) {
          await updateDoc(doc(db, 'users_private', userProfile.uid), {
            email: (userProfile.email || 'user@parkwise.local').slice(0, 200),
            phone: updates.phone.trim().slice(0, 30),
            updatedAt: serverTimestamp(),
          });
        }
        setUserProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: updates.displayName.trim(),
                phone: updates.phone ?? prev.phone,
                preferredLanguage: updates.preferredLanguage,
                vehicleType: updates.vehicleType,
                carModelId: updates.carModelId || prev.carModelId,
              }
            : null
        );
        notify('success', 'Profile updated.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users_public/${userProfile.uid}`);
      }
      return false;
    },
    [setLanguage, setVehicleType, setSelectedCarModelId, selectedCarModelId, userProfile, notify]
  );

  const value: ParkwiseContextValue = {
    authReady,
    firebaseConnected,
    firebaseUser,
    userProfile,
    effectiveRole,
    isDemoUser,
    productionMode,
    settings,
    language,
    reducedMotion,
    vehicleType,
    selectedCarModelId,
    selectedCarModel,
    recentSearches,
    zones,
    sessions,
    reports,
    verifications,
    merchants,
    auditLogs,
    analyticsEvents,
    allUsers,
    loadingData,
    actionBanner,
    clearActionBanner,
    setLanguage,
    setReducedMotion,
    setVehicleType,
    setSelectedCarModelId,
    addRecentSearch,
    toggleProductionMode,
    updateGlobalSettings,
    signInWithGoogle,
    enterDemoRole,
    logout,
    refreshData,
    getZoneAvailability,
    getCarFitForZone,
    trackAnalytics,
    startParkingSession,
    confirmStillParked,
    markSessionStale,
    endParkingSession,
    submitReport,
    submitFieldVerification,
    saveMerchantProfile,
    createZone,
    updateZoneStatus,
    editZoneDetails,
    moderateReport,
    reviewMerchant,
    assignUserRole,
    updateMyProfile,
  };

  return <ParkwiseContext.Provider value={value}>{children}</ParkwiseContext.Provider>;
}

export function useParkwise() {
  const ctx = useContext(ParkwiseContext);
  if (!ctx) throw new Error('useParkwise must be used inside ParkwiseProvider');
  return ctx;
}
