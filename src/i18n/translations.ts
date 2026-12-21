import { ClinicId, QueueStatus, UserRole, VisitType } from '../types/clinic';

export type Language = 'ar' | 'en';

export const VISIT_TYPE_EN: Record<VisitType, string> = {
  كشف: 'New Examination',
  استشارة: 'Consultation',
  'متابعة حمل': 'Pregnancy Follow-up',
};

export const QUEUE_STATUS_EN: Record<QueueStatus, string> = {
  waiting: 'Waiting',
  ready: 'Ready',
  in_progress: 'In Progress',
  returning: 'Returning to Doctor',
  completed: 'Completed & Left',
  cancelled: 'Cancelled / Withdrawn',
};

export const CLINIC_NAME_EN: Record<ClinicId, string> = {
  clinic_1: 'Maadi Clinic',
  clinic_2: 'Tagamoa Clinic (CMC)',
};

export const CLINIC_SHORT_EN: Record<ClinicId, string> = {
  clinic_1: 'Maadi Clinic',
  clinic_2: 'Tagamoa Clinic',
};

export const ROLE_LABELS: Record<Language, Record<UserRole, { label: string; subtitle: string }>> = {
  ar: {
    admin: {
      label: 'الأدمن (مدير النظام)',
      subtitle: 'إدارة الصلاحيات والحد الأقصى للعيادتين',
    },
    doctor: {
      label: 'الدكتور',
      subtitle: 'العيادتين · الروشتة · التحليلات',
    },
    reception_1: {
      label: 'استقبال عيادة المعادي',
      subtitle: 'عيادة المعادي — المعادي الجديدة',
    },
    reception_2: {
      label: 'استقبال عيادة التجمع',
      subtitle: 'عيادة التجمع — التجمع الخامس CMC',
    },
    patient: {
      label: 'واجهة المريض',
      subtitle: 'بوابة الحجز الإلكتروني للمريضات',
    },
  },
  en: {
    admin: {
      label: 'Admin',
      subtitle: 'Permissions & Clinic Capacity Control',
    },
    doctor: {
      label: 'Doctor',
      subtitle: 'Both Clinics · Rx · Analytics',
    },
    reception_1: {
      label: 'Maadi Reception',
      subtitle: 'Maadi Clinic — New Maadi',
    },
    reception_2: {
      label: 'Tagamoa Reception',
      subtitle: 'Tagamoa Clinic — CMC New Cairo',
    },
    patient: {
      label: 'Patient Portal',
      subtitle: 'Online Self-Booking',
    },
  },
};

export const TAB_TITLES: Record<
  Language,
  {
    doctor_dashboard: string;
    reception_queue: string;
    patients_archive: string;
    prescription_builder: string;
    daily_attendance: string;
    analytics: string;
    permissions_settings: string;
    patient_portal: string;
  }
> = {
  ar: {
    doctor_dashboard: 'لوحة الدكتور والبحث السريع',
    reception_queue: 'تجهيز الدور والعيادتين',
    patients_archive: 'ملفات المرضى والـ PDF',
    prescription_builder: 'الروشتة الإلكترونية والتحاليل',
    daily_attendance: 'شيت الحضور اليومي',
    analytics: 'تحليل البيانات والحصر',
    permissions_settings: 'الصلاحيات والحد الأقصى للحالات',
    patient_portal: 'واجهة المريض للحجز',
  },
  en: {
    doctor_dashboard: 'Doctor Dashboard & Quick Search',
    reception_queue: 'Reception Queue Manager',
    patients_archive: 'Patient Records & PDF Archive',
    prescription_builder: 'Digital Prescription & Labs',
    daily_attendance: 'Daily Attendance Sheet',
    analytics: 'Diagnosis & Pregnancy Analytics',
    permissions_settings: 'Permissions & Daily Capacity',
    patient_portal: 'Patient Self-Booking',
  },
};
