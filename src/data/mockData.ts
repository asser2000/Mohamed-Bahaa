import {
  ClinicCapacityMap,
  LabTestTemplate,
  MedicalVisitRecord,
  MedicationTemplate,
  Patient,
  PatientDocument,
  PermissionsMatrix,
  Prescription,
  QueueEntry,
} from '../types/clinic';

export const TODAY_ISO = new Date().toISOString().split('T')[0];

export const INITIAL_PATIENTS: Patient[] = [];

export const INITIAL_DOCUMENTS: PatientDocument[] = [];

export const INITIAL_VISITS: MedicalVisitRecord[] = [];

export const INITIAL_QUEUE: QueueEntry[] = [];

export const INITIAL_PRESCRIPTIONS: Prescription[] = [];

export const OBGYN_MEDICATION_LIBRARY: MedicationTemplate[] = [
  {
    id: 'med-1',
    category: 'مكملات الحمل الأساسية',
    name: 'Folic Acid 5 mg Tab (حمض الفوليك)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'مرة واحدة يومياً صباحاً',
    defaultDuration: 'حتى نهاية الشهر الثالث',
  },
  {
    id: 'med-2',
    category: 'مكملات الحمل الأساسية',
    name: 'Feroglobin B12 Caps (فيروجلوبين)',
    defaultDosage: 'كبسولة واحدة',
    defaultFrequency: 'مرة يومياً بعد الغداء',
    defaultDuration: 'شهر',
    defaultNotes: 'يؤخذ بعيداً عن الكالسيوم ومنتجات الألبان بساعتين',
  },
  {
    id: 'med-3',
    category: 'مكملات الحمل الأساسية',
    name: 'Osteocare Tab (أوستيوكير كالسيوم)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'مرة يومياً بعد العشاء',
    defaultDuration: 'شهر',
  },
  {
    id: 'med-4',
    category: 'مكملات الحمل الأساسية',
    name: 'Pregnacare Max / Plus Caps',
    defaultDosage: 'كبسولتان (أوميجا + فيتامينات)',
    defaultFrequency: 'مرة يومياً بعد الوجبة الرئيسية',
    defaultDuration: 'شهر',
  },
  {
    id: 'med-5',
    category: 'مثبتات الحمل',
    name: 'Duphaston 10 mg Tab (دوفاستون)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'كل 12 ساعة',
    defaultDuration: 'أسبوعين',
  },
  {
    id: 'med-6',
    category: 'مثبتات الحمل',
    name: 'Utrogestan 200 mg Caps (يوتروجستان)',
    defaultDosage: 'كبسولة واحدة',
    defaultFrequency: 'مساءً قبل النوم (مهبلي أو فموي)',
    defaultDuration: 'أسبوعين',
  },
  {
    id: 'med-7',
    category: 'ضغط الحمل والسيولة',
    name: 'Aldomet 250 mg Tab (ألدوميت لضغط الحمل)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'كل 8 ساعات',
    defaultDuration: 'مستمر لحين المراجعة',
  },
  {
    id: 'med-8',
    category: 'ضغط الحمل والسيولة',
    name: 'Jusprin 81 mg Tab (أسبرين أطفال)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'مرة يومياً مساءً',
    defaultDuration: 'حتى الأسبوع 36',
  },
  {
    id: 'med-9',
    category: 'ضغط الحمل والسيولة',
    name: 'Clexane 40 mg / 0.4 ml Pre-filled Syringe',
    defaultDosage: 'حقنة تحت الجلد',
    defaultFrequency: 'مرة واحدة يومياً في نفس الموعد',
    defaultDuration: 'أسبوعين',
  },
  {
    id: 'med-10',
    category: 'غثيان وتقلصات الحمل',
    name: 'Navidoxine Tab (نافيدوكسين للغثيان)',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'قبل النوم (ويمكن نصف قرص صباحاً عند اللزوم)',
    defaultDuration: 'أسبوعين',
  },
  {
    id: 'med-11',
    category: 'تكيس المبايض وتنظيم الدورة',
    name: 'Glucophage 500 mg XR Tab',
    defaultDosage: 'قرص واحد',
    defaultFrequency: 'مرتين يومياً وسط الأكل',
    defaultDuration: 'شهر',
  },
  {
    id: 'med-12',
    category: 'التهابات مهبلية ونزيف',
    name: 'Gyno-Daktarin 400 mg Vaginal Supp',
    defaultDosage: 'لبوسة مهبلية واحدة',
    defaultFrequency: 'مساءً قبل النوم',
    defaultDuration: '3 ليالٍ متتالية',
  },
];

export const OBGYN_LAB_TESTS_LIBRARY: LabTestTemplate[] = [
  {
    id: 'lab-1',
    category: 'تحاليل الحمل الروتينية',
    name: 'صورة دم كاملة (CBC)',
    defaultNotes: 'لمتابعة نسبة الهيموجلوبين والصفائح الدموية',
  },
  {
    id: 'lab-2',
    category: 'تحاليل الحمل الروتينية',
    name: 'تحليل بول كامل ومزرعة بول (Urine Analysis & Culture)',
  },
  {
    id: 'lab-3',
    category: 'تحاليل الحمل الروتينية',
    name: 'فصيلة الدم وعامل ريسوس (ABO & Rh Typing)',
  },
  {
    id: 'lab-4',
    category: 'السكر والغدة الدرقية',
    name: 'تحليل منحنى السكر بالدم (OGTT - 75g)',
    defaultNotes: 'صائم وبعد ساعة وبعد ساعتين',
  },
  {
    id: 'lab-5',
    category: 'السكر والغدة الدرقية',
    name: 'تحليل السكر التراكمي (HbA1c) + صائم وفاطر',
  },
  {
    id: 'lab-6',
    category: 'السكر والغدة الدرقية',
    name: 'وظائف الغدة الدرقية (TSH, Free T4)',
  },
  {
    id: 'lab-7',
    category: 'الحديد والفيتامينات',
    name: 'مخزون الحديد والفيريتين (Serum Iron & Ferritin)',
  },
  {
    id: 'lab-8',
    category: 'الحديد والفيتامينات',
    name: 'تحليل فيتامين د والكالسيوم (Vitamin D3 & Ca)',
  },
  {
    id: 'lab-9',
    category: 'هرمونات وتأخر الإنجاب',
    name: 'هرمونات التبويض والمخزون (FSH, LH, AMH, Prolactin)',
    defaultNotes: 'ثاني أو ثالث يوم الدورة الشهرية',
  },
  {
    id: 'lab-10',
    category: 'هرمونات وتأخر الإنجاب',
    name: 'تحليل الحمل الرقمي بالدم (Quantitative Beta-hCG)',
    defaultNotes: 'يعاد بعد 48 ساعة عند اللزوم',
  },
  {
    id: 'lab-11',
    category: 'أشعة وسونار متخصص',
    name: 'سونار تفصيلي رباعي الأبعاد (4D Anomaly Scan)',
  },
  {
    id: 'lab-12',
    category: 'أشعة وسونار متخصص',
    name: 'دوبلر ملون على الحبل السري والشرايين الرحمية (Doppler)',
  },
];

export const DEFAULT_PERMISSIONS: PermissionsMatrix = {
  admin: {
    canManageQueue: true,
    canSetDailyCapacity: true,
    canUploadArchive: true,
    canViewMedicalHistory: true,
    canEditMedicalHistory: true,
    canBuildPrescriptions: true,
    canViewAttendance: true,
    canViewAnalytics: true,
    canManagePermissions: true,
    allowedClinics: ['clinic_1', 'clinic_2'],
  },
  doctor: {
    canManageQueue: true,
    canSetDailyCapacity: true,
    canUploadArchive: true,
    canViewMedicalHistory: true,
    canEditMedicalHistory: true,
    canBuildPrescriptions: true,
    canViewAttendance: true,
    canViewAnalytics: true,
    canManagePermissions: true,
    allowedClinics: ['clinic_1', 'clinic_2'],
  },
  reception_1: {
    canManageQueue: true,
    canSetDailyCapacity: true,
    canUploadArchive: true,
    canViewMedicalHistory: false,
    canEditMedicalHistory: false,
    canBuildPrescriptions: false,
    canViewAttendance: true,
    canViewAnalytics: false,
    canManagePermissions: false,
    allowedClinics: ['clinic_1'],
  },
  reception_2: {
    canManageQueue: true,
    canSetDailyCapacity: true,
    canUploadArchive: true,
    canViewMedicalHistory: false,
    canEditMedicalHistory: false,
    canBuildPrescriptions: false,
    canViewAttendance: true,
    canViewAnalytics: false,
    canManagePermissions: false,
    allowedClinics: ['clinic_2'],
  },
};

export const DEFAULT_CAPACITY_CONFIG: ClinicCapacityMap = {
  clinic_1: {
    defaultDailyLimit: 20,
    dateOverrides: {},
  },
  clinic_2: {
    defaultDailyLimit: 20,
    dateOverrides: {},
  },
};

