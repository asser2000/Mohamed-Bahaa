export type UserRole = 'admin' | 'doctor' | 'reception_1' | 'reception_2' | 'patient';

export type StaffRole = Exclude<UserRole, 'patient'>;

export type ClinicId = 'clinic_1' | 'clinic_2';

export type VisitType = 'كشف' | 'استشارة' | 'متابعة حمل';

export type QueueStatus =
  | 'waiting'
  | 'ready'
  | 'in_progress'
  | 'returning'
  | 'completed'
  | 'cancelled';

export type DocumentCategory =
  | 'تحاليل'
  | 'أشعة وسونار'
  | 'روشتات سابقة'
  | 'ملف ورقي قديم'
  | 'تقارير طبية';

export type ActiveTab =
  | 'doctor_dashboard'
  | 'reception_queue'
  | 'patients_archive'
  | 'prescription_builder'
  | 'daily_attendance'
  | 'analytics'
  | 'permissions_settings'
  | 'patient_portal';

export interface RolePermissions {
  canManageQueue: boolean;
  canSetDailyCapacity: boolean;
  canUploadArchive: boolean;
  canViewMedicalHistory: boolean;
  canEditMedicalHistory: boolean;
  canBuildPrescriptions: boolean;
  canViewAttendance: boolean;
  canViewAnalytics: boolean;
  canManagePermissions: boolean;
  allowedClinics: ClinicId[];
}

export type PermissionsMatrix = Record<StaffRole, RolePermissions>;

export interface ClinicDateCapacityOverride {
  limit: number;
  manualClosed?: boolean;
}

export interface ClinicCapacityConfig {
  defaultDailyLimit: number;
  dateOverrides: Record<string, ClinicDateCapacityOverride>;
}

export type ClinicCapacityMap = Record<ClinicId, ClinicCapacityConfig>;

export interface ClinicInfo {
  id: ClinicId;
  name: string;
  shortName: string;
  address: string;
  addressEn: string;
  phone: string;
  workingHours: string;
  workingHoursEn: string;
  startHour: number;
  startMinute: number;
  slotDurationMinutes: number;
}

export interface DoctorProfile {
  name: string;
  nameEn: string;
  title: string;
  arabicLines: string[];
  englishLines: string[];
  specialty: string;
  qualifications: string;
  licenseNumber: string;
  socialLabel: string;
  tagline: string;
  taglineEn: string;
  phones: string;
}

export interface HusbandFertilityVisit {
  id: string;
  date: string;
  semenAnalysisSummary?: string;
  diagnosis: string;
  treatmentPlan: string;
  notes?: string;
}

export interface HusbandProfile {
  fullName: string;
  age?: number;
  phone?: string;
  isSmoker: boolean;
  smokingDetails?: string;
  hasHealthIssues: boolean;
  healthIssuesDetails?: string;
  hasReproductiveIssues: boolean;
  linkedFertilityFileNumber?: string;
  fertilityDiagnosis?: string;
  fertilityNotes?: string;
  fertilityVisits?: HusbandFertilityVisit[];
}

export interface Patient {
  id: string;
  fileNumber: string;
  fullName: string;
  phone: string;
  age: number;
  bloodType?: string;
  isMarried?: boolean;
  marriageDate?: string;
  hasGivenBirthBefore?: boolean;
  previousDeliveriesCount?: number;
  hasPreviousSurgeries?: boolean;
  previousSurgeriesDetails?: string;
  isPregnant: boolean;
  lmpDate?: string;
  eddDate?: string;
  currentPregnancyWeek?: number;
  gravida?: number;
  para?: number;
  chronicConditions: string[];
  allergies: string[];
  husband?: HusbandProfile;
  createdAt: string;
  lastVisitDate?: string;
}

export interface PatientDocument {
  id: string;
  patientId: string;
  title: string;
  category: DocumentCategory;
  uploadDate: string;
  fileName: string;
  fileSize: string;
  fileType: 'pdf' | 'image';
  previewDataUrl?: string;
  summaryNote: string;
  uploadedBy: string;
}

export interface MedicalVisitRecord {
  id: string;
  patientId: string;
  date: string;
  clinicId: ClinicId;
  visitType: VisitType;
  isPregnancyFollowUp: boolean;
  pregnancyWeek?: number;
  symptoms: string;
  diagnosis: string;
  clinicalNotes: string;
  vitals?: {
    bp?: string;
    weight?: string;
    hb?: string;
  };
  linkedDocumentIds: string[];
  prescriptionId?: string;
  sketchDataUrl?: string;
  sketchTitle?: string;
}

export interface ClinicalSketch {
  id: string;
  patientId: string;
  date: string;
  title: string;
  notes?: string;
  imageDataUrl: string;
  createdBy: string;
}

export interface QueueEntry {
  id: string;
  ticketNumber: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientFileNumber: string;
  clinicId: ClinicId;
  visitType: VisitType;
  isPregnancyFollowUp: boolean;
  status: QueueStatus;
  arrivalTime: string;
  appointmentTime?: string;
  date: string;
  bookingSource: 'reception' | 'portal';
  notes?: string;
}

export interface PrescriptionItem {
  id: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes?: string;
}

export interface LabTestOrder {
  id: string;
  testName: string;
  notes?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientFileNumber: string;
  clinicId: ClinicId;
  date: string;
  diagnosis: string;
  items: PrescriptionItem[];
  labTests: LabTestOrder[];
  instructions: string;
  followUpDate?: string;
}

export interface MedicationTemplate {
  id: string;
  category: string;
  name: string;
  defaultDosage: string;
  defaultFrequency: string;
  defaultDuration: string;
  defaultNotes?: string;
}

export interface LabTestTemplate {
  id: string;
  category: string;
  name: string;
  defaultNotes?: string;
}

export interface SelfBookingPayload {
  fullName: string;
  phone: string;
  clinicId: ClinicId;
  visitTypeSelection: VisitType;
  preferredDate: string;
  preferredTime?: string;
  notes?: string;
}

export interface RoleDefinition {
  id: UserRole;
  label: string;
  userName: string;
  subtitle: string;
  assignedClinic?: ClinicId;
}

export const DOCTOR_PROFILE: DoctorProfile = {
  name: 'د. محمد أحمد بهاء الدين',
  nameEn: 'Dr. Mohamed Ahmed Bahaa Eldin',
  title: 'استشاري وأستاذ م النساء والتوليد والعقم والمناظير والحقن المجهري',
  arabicLines: [
    'دكتور',
    'محمد أحمد بهاء الدين',
    'استشاري وأستاذ م النساء والتوليد',
    'والعقم والمناظير والحقن المجهري',
    'دكتوراه النساء والتوليد - القصر العيني',
    'كلية الطب - جامعة القاهرة',
    'عضو الجمعية الأوروبية لأطفال الأنابيب',
    'زميل الكلية الملكية بإنجلترا',
  ],
  englishLines: [
    'Dr. Mohamed Ahmed Bahaa Eldin',
    'Consultant and Assistant Professor',
    'of Obstetrics & Gynecology',
    'M.D Cairo University - Kasr Alaini Hospital',
    'Member of ESHRE',
    'MRCOG',
  ],
  specialty: 'دكتوراه النساء والتوليد - القصر العيني · كلية الطب - جامعة القاهرة',
  qualifications: 'عضو الجمعية الأوروبية لأطفال الأنابيب (ESHRE) · زميل الكلية الملكية بإنجلترا (MRCOG)',
  licenseNumber: 'القصر العيني — جامعة القاهرة',
  socialLabel: 'Dr.Mohamed Bahaa Clinic | عيادات دكتور محمد بهاء للنساء والتوليد',
  tagline: 'معاكى لآخر المشوار',
  taglineEn: 'With you until the end of the journey',
  phones: '0182084481 / 0114377445',
};

export const CLINICS: Record<ClinicId, ClinicInfo> = {
  clinic_1: {
    id: 'clinic_1',
    name: 'عيادة المعادي',
    shortName: 'عيادة المعادي',
    address: 'المعادي: ٢٩ شارع النصر، المعادي الجديدة، أمام سيراميكا كليوباترا - الدور الأرضي',
    addressEn: 'Maadi: 29 El-Nasr St., New Maadi, in front of Ceramica Cleopatra - Ground Floor',
    phone: '0182084481 / 0114377445',
    workingHours: 'تبدأ من 5:00 مساءً · 10 دقائق لكل حالة',
    workingHoursEn: 'Starts 5:00 PM · 10 min per slot',
    startHour: 17,
    startMinute: 0,
    slotDurationMinutes: 10,
  },
  clinic_2: {
    id: 'clinic_2',
    name: 'عيادة التجمع',
    shortName: 'عيادة التجمع',
    address: 'التجمع الخامس: شارع التسعين الشمالي - عيادات "كايرو ميديكال سنتر CMC" الدور الثالث - عيادة ٣٠٨ القاهرة الجديدة',
    addressEn: 'Fifth Settlement: North 90th St. - Cairo Medical Center (CMC), 3rd Floor, Clinic 308, New Cairo',
    phone: '0182084481 / 0114377445',
    workingHours: 'تبدأ من 5:00 مساءً · 10 دقائق لكل حالة',
    workingHoursEn: 'Starts 5:00 PM · 10 min per slot',
    startHour: 17,
    startMinute: 0,
    slotDurationMinutes: 10,
  },
};

export const ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    label: 'الأدمن (مدير النظام)',
    userName: 'إدارة العيادات (Admin)',
    subtitle: 'ضبط الصلاحيات والحد الأقصى للحالات',
  },
  {
    id: 'doctor',
    label: 'الدكتور',
    userName: 'د. محمد أحمد بهاء الدين',
    subtitle: 'البحث السريع · الروشتة · التحليلات',
  },
  {
    id: 'reception_1',
    label: 'استقبال عيادة المعادي',
    userName: 'أ. منة الله طارق',
    subtitle: 'عيادة المعادي — المعادي الجديدة',
    assignedClinic: 'clinic_1',
  },
  {
    id: 'reception_2',
    label: 'استقبال عيادة التجمع',
    userName: 'أ. يارا خالد',
    subtitle: 'عيادة التجمع — كايرو ميديكال سنتر CMC',
    assignedClinic: 'clinic_2',
  },
  {
    id: 'patient',
    label: 'واجهة المريض',
    userName: 'بوابة الحجز الإلكتروني',
    subtitle: 'حجز المواعيد للمريضات',
  },
];

export const VISIT_TYPES: VisitType[] = ['كشف', 'استشارة', 'متابعة حمل'];

export const QUEUE_STATUS_LABELS: Record<QueueStatus, string> = {
  waiting: 'في الانتظار',
  ready: 'جاهز للدخول',
  in_progress: 'داخل الكشف',
  returning: 'سيعود للدكتور',
  completed: 'انتهى وغادر',
  cancelled: 'ملغي / مسحوب',
};

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'تحاليل',
  'أشعة وسونار',
  'روشتات سابقة',
  'ملف ورقي قديم',
  'تقارير طبية',
];
