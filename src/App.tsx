import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  ClipboardList,
  FileSpreadsheet,
  FolderOpen,
  Languages,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Pill,
  ShieldCheck,
  Stethoscope,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { ClinicLogoImage, MotherBabyWatermarkSvg } from './components/ClinicLogoMark';
import { DailyAttendanceView } from './components/DailyAttendanceView';
import { DoctorDashboardView } from './components/DoctorDashboardView';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { LoginView } from './components/LoginView';
import { PatientArchiveView } from './components/PatientArchiveView';
import { PatientPortalView } from './components/PatientPortalView';
import { PermissionsAndCapacityView } from './components/PermissionsAndCapacityView';
import { PrescriptionBuilderView } from './components/PrescriptionBuilderView';
import { ReceptionQueueView } from './components/ReceptionQueueView';
import { Language, ROLE_LABELS, TAB_TITLES } from './i18n/translations';
import { AuthenticatedStaff, authService } from './services/authService';
import { clinicService } from './services/clinicService';
import {
  ActiveTab,
  ClinicCapacityMap,
  DOCTOR_PROFILE,
  MedicalVisitRecord,
  Patient,
  PatientDocument,
  PermissionsMatrix,
  Prescription,
  QueueEntry,
  RolePermissions,
  StaffRole,
  UserRole,
} from './types/clinic';

interface NavItem {
  id: ActiveTab;
  icon: React.ComponentType<{ className?: string }>;
}

const DEFAULT_TAB_BY_ROLE: Record<UserRole, ActiveTab> = {
  admin: 'permissions_settings',
  doctor: 'doctor_dashboard',
  reception_1: 'reception_queue',
  reception_2: 'reception_queue',
  patient: 'patient_portal',
};

function computeAvailableTabs(role: UserRole, perms: RolePermissions): NavItem[] {
  if (role === 'patient') {
    return [{ id: 'patient_portal', icon: CalendarPlus }];
  }

  const items: NavItem[] = [];
  if (role === 'doctor' || role === 'admin') {
    items.push({ id: 'doctor_dashboard', icon: Stethoscope });
  }
  if (perms.canManageQueue) {
    items.push({
      id: 'reception_queue',
      icon: role === 'reception_1' || role === 'reception_2' ? ClipboardList : Users,
    });
  }
  if (
    perms.canViewMedicalHistory ||
    perms.canEditMedicalHistory ||
    perms.canUploadArchive ||
    perms.canBuildPrescriptions
  ) {
    items.push({ id: 'patients_archive', icon: FolderOpen });
  }
  if (perms.canBuildPrescriptions) {
    items.push({ id: 'prescription_builder', icon: Pill });
  }
  if (perms.canViewAttendance) {
    items.push({ id: 'daily_attendance', icon: FileSpreadsheet });
  }
  if (perms.canViewAnalytics) {
    items.push({ id: 'analytics', icon: BarChart3 });
  }
  if (perms.canManagePermissions || perms.canSetDailyCapacity) {
    items.push({ id: 'permissions_settings', icon: ShieldCheck });
  }
  if (role === 'doctor' || role === 'admin') {
    items.push({ id: 'patient_portal', icon: CalendarPlus });
  }
  return items;
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthenticatedStaff | null>(null);
  const [guestPatientPortal, setGuestPatientPortal] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('doctor_dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role: UserRole = authUser ? authUser.role : 'patient';

  // Language (ar / en) & Dark Mode
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem('bahaa_clinic_lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bahaa_clinic_dark') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('bahaa_clinic_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('bahaa_clinic_dark', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const isAr = lang === 'ar';

  // Reactive clinic state synced with clinicService
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [rxPatientId, setRxPatientId] = useState<string | null>(null);
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    doc: PatientDocument;
    patient: Patient;
  } | null>(null);

  const refreshData = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const patients: Patient[] = useMemo(() => {
    void refreshTick;
    return clinicService.getPatients();
  }, [refreshTick]);

  const queue: QueueEntry[] = useMemo(() => {
    void refreshTick;
    return clinicService.getAllQueue();
  }, [refreshTick]);

  const visits: MedicalVisitRecord[] = useMemo(() => {
    void refreshTick;
    return clinicService.getAllVisits();
  }, [refreshTick]);

  const prescriptions: Prescription[] = useMemo(() => {
    void refreshTick;
    return clinicService.getPrescriptions();
  }, [refreshTick]);

  const permissionsMatrix: PermissionsMatrix = useMemo(() => {
    void refreshTick;
    return clinicService.getPermissions();
  }, [refreshTick]);

  const capacityConfig: ClinicCapacityMap = useMemo(() => {
    void refreshTick;
    return clinicService.getCapacityConfig();
  }, [refreshTick]);

  const activePermissions: RolePermissions = useMemo(() => {
    if (role === 'patient') {
      return permissionsMatrix.reception_1;
    }
    return permissionsMatrix[role];
  }, [role, permissionsMatrix]);

  const availableTabs = useMemo(
    () => computeAvailableTabs(role, activePermissions),
    [role, activePermissions]
  );

  const effectiveActiveTab: ActiveTab = useMemo(() => {
    if (availableTabs.some((t) => t.id === activeTab)) {
      return activeTab;
    }
    return availableTabs[0]?.id || DEFAULT_TAB_BY_ROLE[role];
  }, [availableTabs, activeTab, role]);

  const handleLoginSuccess = (user: AuthenticatedStaff) => {
    setAuthUser(user);
    setGuestPatientPortal(false);
    const nextPerms = permissionsMatrix[user.role];
    const allowed = computeAvailableTabs(user.role, nextPerms).map((t) => t.id);
    setActiveTab(allowed[0] || DEFAULT_TAB_BY_ROLE[user.role]);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await authService.logout();
    setAuthUser(null);
    setGuestPatientPortal(false);
    setSelectedPatientId(null);
    setRxPatientId(null);
    setSelectedRxId(null);
    setPreviewState(null);
    setMobileMenuOpen(false);
  };

  const handleOpenPatientProfile = (patientId: string) => {
    setSelectedPatientId(patientId);
    setActiveTab('patients_archive');
    setMobileMenuOpen(false);
  };

  const handleStartPrescription = (patientId: string) => {
    setRxPatientId(patientId);
    setSelectedRxId(null);
    setActiveTab('prescription_builder');
    setMobileMenuOpen(false);
  };

  const handleOpenSavedPrescription = (rxId: string) => {
    setSelectedRxId(rxId);
    setActiveTab('prescription_builder');
    setMobileMenuOpen(false);
  };

  const activeNavTitle = TAB_TITLES[lang][effectiveActiveTab];

  // Utility toggle buttons (Language AR/EN + Dark Mode)
  const UtilityToggles = (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        title={isAr ? 'Switch to English' : 'التبديل للعربية'}
        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 whitespace-nowrap"
      >
        <Languages className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
        <span>{isAr ? 'EN' : 'عربي'}</span>
      </button>

      <button
        type="button"
        onClick={() => setDarkMode((d) => !d)}
        aria-label={darkMode ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
        title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
        className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-amber-300 dark:hover:bg-stone-700"
      >
        {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );

  // Unauthenticated Patient Self-Booking Portal
  if (!authUser && guestPatientPortal) {
    return (
      <div className="relative min-h-screen bg-[#FAF8F7] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
        {/* Background Watermark */}
        <div
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center text-[#7D5A5A] opacity-[0.045] dark:text-[#D5A79F] dark:opacity-[0.04] select-none no-print"
          aria-hidden="true"
        >
          <MotherBabyWatermarkSvg className="h-[440px] w-[440px]" />
        </div>

        <header className="relative z-10 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-8 dark:border-stone-800 dark:bg-stone-900/95 no-print">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ClinicLogoImage size="sm" />
              <div>
                <span className="block text-sm font-bold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                  {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
                </span>
                <span className="hidden text-[11px] text-[#B47971] sm:block">
                  {isAr ? DOCTOR_PROFILE.tagline : DOCTOR_PROFILE.taglineEn}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {UtilityToggles}
              <button
                type="button"
                onClick={() => setGuestPatientPortal(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#5A3E3E] whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{isAr ? 'دخول الموظفين' : 'Staff Login'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-10 px-4 py-6 sm:px-8 sm:py-8">
          <PatientPortalView lang={lang} queue={queue} onBookingCreated={refreshData} />
        </main>
      </div>
    );
  }

  // Staff Login Gate
  if (!authUser) {
    return (
      <LoginView
        lang={lang}
        darkMode={darkMode}
        onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onLoginSuccess={handleLoginSuccess}
        onOpenPatientPortal={() => setGuestPatientPortal(true)}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen bg-[#FAF8F7] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {/* Subtle Full-App OB/GYN Watermark Background */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center text-[#7D5A5A] opacity-[0.045] dark:text-[#D5A79F] dark:opacity-[0.04] select-none no-print"
        aria-hidden="true"
      >
        <MotherBabyWatermarkSvg className="h-[480px] w-[480px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={`relative z-10 hidden w-72 shrink-0 flex-col bg-white lg:flex dark:bg-stone-900 no-print ${
          isAr
            ? 'border-l border-stone-200 dark:border-stone-800'
            : 'border-r border-stone-200 dark:border-stone-800'
        }`}
      >
        {/* Prominent Clinic Brand Logo */}
        <div className="border-b border-stone-100 px-5 py-5 dark:border-stone-800">
          <div className="flex items-center gap-3.5">
            <ClinicLogoImage size="md" className="shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
              </h1>
              <p className="mt-0.5 truncate text-[11px] font-medium text-stone-600 dark:text-stone-400">
                {isAr ? 'النساء والتوليد والحقن المجهري' : 'Obstetrics & Gynecology'}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-bold text-[#B47971]">
                {isAr ? DOCTOR_PROFILE.tagline : DOCTOR_PROFILE.taglineEn}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {availableTabs.map((item) => {
            const Icon = item.icon;
            const isActive = effectiveActiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isAr ? 'text-right' : 'text-left'
                } ${
                  isActive
                    ? 'bg-[#FAF1EF] text-[#6E4E4E] dark:bg-[#3A2828] dark:text-[#E5C4BE]'
                    : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#6E4E4E] dark:text-[#DFB6AE]' : 'text-stone-400'
                  }`}
                />
                <span className="truncate">{TAB_TITLES[lang][item.id]}</span>
              </button>
            );
          })}
        </nav>

        {/* Authenticated Account Card & Sign Out */}
        <div className="border-t border-stone-100 p-4 space-y-3 dark:border-stone-800">
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 dark:border-stone-700 dark:bg-stone-800/70">
            <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
              {isAr ? authUser.displayNameAr : authUser.displayNameEn}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {ROLE_LABELS[lang][authUser.role].label}
            </p>
            <p
              dir="ltr"
              className={`mt-1 font-mono text-[10.5px] font-semibold text-[#8A5E5A] dark:text-[#DFB6AE] ${
                isAr ? 'text-right' : 'text-left'
              }`}
            >
              @{authUser.username}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-stone-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-4 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <ClinicLogoImage size="sm" />
                <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {availableTabs.map((item) => {
                const Icon = item.icon;
                const isActive = effectiveActiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      isAr ? 'text-right' : 'text-left'
                    } ${
                      isActive
                        ? 'bg-[#FAF1EF] text-[#6E4E4E] dark:bg-[#3A2828] dark:text-[#E5C4BE]'
                        : 'text-stone-600 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{TAB_TITLES[lang][item.id]}</span>
                  </button>
                );
              })}

              <div className="mt-6 border-t border-stone-100 pt-4 space-y-3 dark:border-stone-800">
                <div className="rounded-lg bg-stone-50 px-3 py-2.5 dark:bg-stone-800">
                  <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                    {isAr ? authUser.displayNameAr : authUser.displayNameEn}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    {ROLE_LABELS[lang][authUser.role].label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                </button>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Bar with Language Icon + Dark Mode Toggle */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 dark:border-stone-800 dark:bg-stone-900/95 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-50 lg:hidden dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 truncate text-xs sm:text-sm">
              <span className="font-bold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                {ROLE_LABELS[lang][role].label}
              </span>
              <span className="text-stone-300 dark:text-stone-600">/</span>
              <span className="truncate font-medium text-stone-600 dark:text-stone-400">
                {activeNavTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {UtilityToggles}
            <span className="hidden text-xs font-semibold text-stone-600 dark:text-stone-300 sm:inline whitespace-nowrap">
              {isAr ? authUser.displayNameAr : authUser.displayNameEn}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title={isAr ? 'تسجيل الخروج' : 'Sign Out'}
              aria-label={isAr ? 'تسجيل الخروج' : 'Sign Out'}
              className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 lg:hidden dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {effectiveActiveTab === 'doctor_dashboard' && (
              <DoctorDashboardView
                lang={lang}
                permissions={activePermissions}
                patients={patients}
                queue={queue}
                onOpenPatientProfile={handleOpenPatientProfile}
                onStartPrescription={handleStartPrescription}
                onPreviewDocument={(doc, patient) => setPreviewState({ doc, patient })}
                onDataChanged={refreshData}
              />
            )}

            {effectiveActiveTab === 'reception_queue' && (
              <ReceptionQueueView
                lang={lang}
                role={role}
                permissions={activePermissions}
                patients={patients}
                queue={queue}
                onDataChanged={refreshData}
                onOpenPatientProfile={handleOpenPatientProfile}
              />
            )}

            {effectiveActiveTab === 'patients_archive' && (
              <PatientArchiveView
                lang={lang}
                role={role}
                permissions={activePermissions}
                patients={patients}
                prescriptions={prescriptions}
                selectedPatientId={selectedPatientId}
                onSelectPatient={setSelectedPatientId}
                onPreviewDocument={(doc, patient) => setPreviewState({ doc, patient })}
                onStartPrescription={
                  activePermissions.canBuildPrescriptions ? handleStartPrescription : undefined
                }
                onOpenSavedPrescription={
                  activePermissions.canBuildPrescriptions
                    ? handleOpenSavedPrescription
                    : undefined
                }
                onDataChanged={refreshData}
              />
            )}

            {effectiveActiveTab === 'prescription_builder' && (
              <PrescriptionBuilderView
                lang={lang}
                patients={patients}
                prescriptions={prescriptions}
                initialPatientId={rxPatientId}
                initialPrescriptionId={selectedRxId}
                onDataChanged={refreshData}
                onOpenPatientProfile={handleOpenPatientProfile}
              />
            )}

            {effectiveActiveTab === 'daily_attendance' && (
              <DailyAttendanceView
                lang={lang}
                role={role}
                permissions={activePermissions}
                queue={queue}
                onOpenPatientProfile={handleOpenPatientProfile}
              />
            )}

            {effectiveActiveTab === 'analytics' && <AnalyticsView lang={lang} visits={visits} />}

            {effectiveActiveTab === 'permissions_settings' && (
              <PermissionsAndCapacityView
                lang={lang}
                currentRole={role as StaffRole}
                permissionsMatrix={permissionsMatrix}
                capacityConfig={capacityConfig}
                onDataChanged={refreshData}
              />
            )}

            {effectiveActiveTab === 'patient_portal' && (
              <PatientPortalView lang={lang} queue={queue} onBookingCreated={refreshData} />
            )}
          </div>
        </main>
      </div>

      {/* Global Document Preview Modal */}
      <DocumentPreviewModal
        document={previewState?.doc || null}
        patientName={previewState?.patient.fullName}
        patientFileNumber={previewState?.patient.fileNumber}
        onClose={() => setPreviewState(null)}
      />
    </div>
  );
}
