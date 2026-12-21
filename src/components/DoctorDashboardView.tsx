import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Baby,
  CheckCircle2,
  FileText,
  FolderOpen,
  Lock,
  Phone,
  PhoneCall,
  Pill,
  RotateCcw,
  Search,
  Stethoscope,
  Unlock,
  UserMinus,
} from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import { CLINIC_SHORT_EN, Language, VISIT_TYPE_EN } from '../i18n/translations';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  MedicalVisitRecord,
  Patient,
  PatientDocument,
  QueueEntry,
  QueueStatus,
  RolePermissions,
} from '../types/clinic';

interface DoctorDashboardViewProps {
  lang: Language;
  permissions: RolePermissions;
  patients: Patient[];
  queue: QueueEntry[];
  onOpenPatientProfile: (patientId: string) => void;
  onStartPrescription: (patientId: string) => void;
  onPreviewDocument: (doc: PatientDocument, patient: Patient) => void;
  onDataChanged: () => void;
}

export function DoctorDashboardView({
  lang,
  permissions,
  patients,
  queue,
  onOpenPatientProfile,
  onStartPrescription,
  onPreviewDocument,
  onDataChanged,
}: DoctorDashboardViewProps) {
  const isAr = lang === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [quickCallMode, setQuickCallMode] = useState(false);
  const [selectedCallPatientId, setSelectedCallPatientId] = useState<string>(
    patients[0]?.id || ''
  );

  const allowedClinics = useMemo<ClinicId[]>(
    () =>
      permissions.allowedClinics.length > 0
        ? permissions.allowedClinics
        : ['clinic_1', 'clinic_2'],
    [permissions.allowedClinics]
  );

  const readyOrActiveQueue = useMemo(
    () =>
      queue.filter(
        (q) =>
          q.date === TODAY_ISO &&
          allowedClinics.includes(q.clinicId) &&
          (q.status === 'ready' || q.status === 'in_progress' || q.status === 'returning')
      ),
    [queue, allowedClinics]
  );

  const todayStats = useMemo(() => {
    const todayEntries = queue.filter(
      (q) =>
        q.date === TODAY_ISO &&
        allowedClinics.includes(q.clinicId) &&
        q.status !== 'cancelled'
    );
    const waiting = todayEntries.filter((q) => q.status === 'waiting').length;
    const ready = todayEntries.filter((q) => q.status === 'ready').length;
    const completed = todayEntries.filter((q) => q.status === 'completed').length;
    return { total: todayEntries.length, waiting, ready, completed };
  }, [queue, allowedClinics]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.fileNumber.toLowerCase().includes(q) ||
        p.phone.includes(q)
    );
  }, [patients, searchQuery]);

  const activeCallPatient = useMemo(() => {
    return (
      patients.find((p) => p.id === selectedCallPatientId) ||
      (searchResults.length > 0 ? searchResults[0] : patients[0])
    );
  }, [patients, selectedCallPatientId, searchResults]);

  const activePatientVisits: MedicalVisitRecord[] = useMemo(() => {
    if (!activeCallPatient) return [];
    return clinicService.getPatientVisits(activeCallPatient.id);
  }, [activeCallPatient]);

  const activePatientDocs: PatientDocument[] = useMemo(() => {
    if (!activeCallPatient) return [];
    return clinicService.getPatientDocuments(activeCallPatient.id);
  }, [activeCallPatient]);

  const lastVisit = activePatientVisits[0];

  const handleEnterConsult = (entry: QueueEntry) => {
    clinicService.updateQueueStatus(entry.id, 'in_progress');
    onDataChanged();
    onOpenPatientProfile(entry.patientId);
  };

  const handleQueueQuickStatus = (queueId: string, nextStatus: QueueStatus) => {
    clinicService.updateQueueStatus(queueId, nextStatus);
    onDataChanged();
  };

  const handleCapacityLimitChange = (clinicId: ClinicId, nextLimit: number) => {
    const currentStatus = clinicService.getClinicDayCapacityStatus(clinicId, TODAY_ISO);
    clinicService.setClinicDateCapacity(
      clinicId,
      TODAY_ISO,
      Math.max(1, nextLimit),
      currentStatus.manualClosed
    );
    onDataChanged();
  };

  const handleToggleBookingLock = (clinicId: ClinicId) => {
    const currentStatus = clinicService.getClinicDayCapacityStatus(clinicId, TODAY_ISO);
    clinicService.setClinicDateCapacity(
      clinicId,
      TODAY_ISO,
      currentStatus.limit,
      !currentStatus.manualClosed
    );
    onDataChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr ? 'لوحة الدكتور والبحث السريع' : 'Doctor Dashboard & Quick Search'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr
              ? 'الوصول الفوري للحالات الجاهزة للدخول أو مراجعة ملف المريضة أثناء المكالمات الهاتفية'
              : 'Instant access to ready patients and mobile-friendly call review from home'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setQuickCallMode((v) => !v)}
          className={`inline-flex items-center gap-2 self-start rounded-lg border px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
            quickCallMode
              ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
              : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <PhoneCall className="h-4 w-4" />
          <span>
            {quickCallMode
              ? isAr
                ? 'إغلاق وضع المكالمات السريع'
                : 'Close Quick Call Mode'
              : isAr
              ? 'وضع المكالمات السريع (من البيت)'
              : 'Quick Call Mode'}
          </span>
        </button>
      </div>

      {/* Global Search Bar */}
      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <label
          htmlFor="doctor-global-search"
          className="block text-xs font-bold text-stone-700 dark:text-stone-300"
        >
          {isAr
            ? 'بحث فوري في جميع ملفات الفرعين (الاسم · رقم الملف · رقم الهاتف)'
            : 'Instant Global Search (Name · File # · Phone)'}
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute right-3.5 top-3.5 h-5 w-5 text-stone-400" />
          <input
            id="doctor-global-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr
                ? 'اكتب اسم المريضة (مثال: نورهان) أو رقم الملف (OB-2026-101) أو رقم الهاتف...'
                : 'Search by patient name, OB-2026-101, or phone...'
            }
            className="w-full rounded-lg border border-stone-200 bg-stone-50 py-3 pr-11 pl-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#7B5656] focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          />
        </div>

        {searchQuery.trim() !== '' && (
          <div className="mt-3 divide-y divide-stone-100 rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-700 dark:bg-stone-900">
            {searchResults.length === 0 ? (
              <p className="p-4 text-center text-sm text-stone-500">
                {isAr ? `لا توجد ملفات مطابقة لـ "${searchQuery}"` : 'No matching records found.'}
              </p>
            ) : (
              searchResults.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {p.fullName}
                      </span>
                      <span className="text-xs text-stone-400">·</span>
                      <span className="font-mono text-xs text-stone-600 tabular-nums dark:text-stone-400">
                        {p.fileNumber}
                      </span>
                      <span className="text-xs text-stone-400">·</span>
                      <span className="font-mono text-xs text-stone-600 tabular-nums dark:text-stone-400">
                        {p.phone}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      {p.isPregnant
                        ? isAr
                          ? `حامل — الأسبوع ${p.currentPregnancyWeek ?? '-'}`
                          : `Pregnant — Week ${p.currentPregnancyWeek ?? '-'}`
                        : isAr
                        ? 'متابعة نساء'
                        : 'GYN Care'}
                      {p.chronicConditions.length > 0 &&
                        ` · ${p.chronicConditions.join('، ')}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCallPatientId(p.id);
                        setQuickCallMode(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                      <span>{isAr ? 'ملخص المكالمة' : 'Call Brief'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPatientProfile(p.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>{isAr ? 'فتح الملف الكامل' : 'Open File'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Quick Call Mode Card */}
      {quickCallMode && activeCallPatient && (
        <section className="rounded-xl border border-[#C7A9A4] bg-white p-5 sm:p-6 dark:border-[#7B5656] dark:bg-stone-900">
          <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-center dark:border-stone-800">
            <div>
              <span className="text-xs font-bold text-[#B47971]">
                {isAr ? 'بطاقة وضع المكالمات السريع' : 'Quick Call Summary Card'}
              </span>
              <h3 className="mt-1 text-xl font-bold text-stone-900 dark:text-stone-100">
                {activeCallPatient.fullName}
              </h3>
              <p className="mt-0.5 text-xs text-stone-500 tabular-nums dark:text-stone-400">
                {activeCallPatient.fileNumber} · {activeCallPatient.age}{' '}
                {isAr ? 'سنة' : 'yrs'} · {activeCallPatient.bloodType || '-'} ·{' '}
                <a
                  href={`tel:${activeCallPatient.phone}`}
                  className="font-mono font-semibold text-[#6E4E4E] underline dark:text-[#DFB6AE]"
                >
                  {activeCallPatient.phone}
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select patient"
                value={activeCallPatient.id}
                onChange={(e) => setSelectedCallPatientId(e.target.value)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.fileNumber})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onOpenPatientProfile(activeCallPatient.id)}
                className="rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
              >
                {isAr ? 'فتح الأرشيف الكامل' : 'Full Archive'}
              </button>
              {permissions.canBuildPrescriptions && (
                <button
                  type="button"
                  onClick={() => onStartPrescription(activeCallPatient.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 whitespace-nowrap"
                >
                  <Pill className="h-3.5 w-3.5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                  <span>{isAr ? 'روشتة سريعة' : 'Quick Rx'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="space-y-4">
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800/70">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-700 dark:text-stone-200">
                  <Baby className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                  <span>{isAr ? 'حالة الحمل والتاريخ التوليدي' : 'Pregnancy Status'}</span>
                </div>
                {activeCallPatient.isPregnant ? (
                  <div className="mt-2 space-y-1 text-sm">
                    <p className="font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                      {isAr
                        ? `الأسبوع ${activeCallPatient.currentPregnancyWeek ?? '-'} من الحمل`
                        : `Week ${activeCallPatient.currentPregnancyWeek ?? '-'}`}
                    </p>
                    <p className="text-xs text-stone-600 tabular-nums dark:text-stone-400">
                      {isAr ? 'الولادة المتوقعة:' : 'EDD:'}{' '}
                      {activeCallPatient.eddDate || '-'}
                    </p>
                    <p className="text-xs text-stone-500 tabular-nums dark:text-stone-400">
                      G{activeCallPatient.gravida ?? '-'} P{activeCallPatient.para ?? '-'}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                    {isAr ? 'غير حامل حالياً · متابعة أمراض نساء' : 'Non-pregnant · GYN Care'}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800/70">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-700 dark:text-stone-200">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>{isAr ? 'الأمراض المزمنة والحساسية' : 'Conditions & Allergies'}</span>
                </div>
                <div className="mt-2 space-y-1.5 text-xs">
                  <p className="text-stone-700 dark:text-stone-300">
                    <span className="font-semibold">
                      {isAr ? 'حالات مزمنة: ' : 'Chronic: '}
                    </span>
                    {activeCallPatient.chronicConditions.length > 0
                      ? activeCallPatient.chronicConditions.join('، ')
                      : isAr
                      ? 'لا توجد'
                      : 'None'}
                  </p>
                  <p
                    className={
                      activeCallPatient.allergies.length > 0
                        ? 'font-bold text-rose-700 dark:text-rose-400'
                        : 'text-stone-700 dark:text-stone-300'
                    }
                  >
                    <span className="font-semibold">
                      {isAr ? 'حساسية الأدوية: ' : 'Allergies: '}
                    </span>
                    {activeCallPatient.allergies.length > 0
                      ? activeCallPatient.allergies.join('، ')
                      : isAr
                      ? 'لا توجد'
                      : 'None'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-200">
                  {isAr ? 'ملخص آخر زيارة مسجلة' : 'Last Visit Summary'}
                </span>
                {lastVisit && (
                  <span className="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                    {lastVisit.date}
                  </span>
                )}
              </div>
              {lastVisit ? (
                <div className="mt-3 space-y-2 text-sm">
                  <p className="font-bold text-stone-900 dark:text-stone-100">
                    {lastVisit.diagnosis}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {lastVisit.symptoms}
                  </p>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                    {lastVisit.clinicalNotes}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-stone-500">
                  {isAr ? 'لا توجد زيارات مسجلة سابقاً.' : 'No prior visits.'}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800/40">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-200">
                {isAr ? 'أحدث التحاليل والملفات (PDF)' : 'Latest PDFs & Labs'}
              </span>
              {activePatientDocs.length === 0 ? (
                <p className="mt-3 text-xs text-stone-500">
                  {isAr ? 'لا توجد مستندات مؤرشفة.' : 'No documents.'}
                </p>
              ) : (
                <div className="mt-3 divide-y divide-stone-100 dark:divide-stone-700">
                  {activePatientDocs.slice(0, 3).map((doc) => (
                    <div key={doc.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                            {doc.title}
                          </p>
                          <p className="text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                            {doc.category} · {doc.uploadDate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onPreviewDocument(doc, activeCallPatient)}
                          className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-1 text-[11px] font-semibold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-stone-600 dark:text-[#DFB6AE] dark:hover:bg-stone-700 shrink-0"
                        >
                          <FileText className="h-3 w-3" />
                          <span>{isAr ? 'معاينة' : 'View'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Daily Capacity & Booking Lock Controls */}
      {permissions.canSetDailyCapacity && (
        <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-3 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {isAr
                ? 'التحكم في عدد حالات اليوم وقفل الحجز الإلكتروني'
                : 'Today Clinic Capacity & Booking Lock'}
            </h3>
            <span className="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
              {TODAY_ISO}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {allowedClinics.map((cId) => {
              const st = clinicService.getClinicDayCapacityStatus(cId, TODAY_ISO);
              return (
                <div
                  key={cId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-stone-50/70 px-4 py-3 dark:border-stone-700 dark:bg-stone-800/60"
                >
                  <div>
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      {isAr ? CLINICS[cId].name : CLINIC_SHORT_EN[cId]}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-semibold tabular-nums ${
                        st.isClosed
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isAr
                        ? `المحجوز: ${st.bookedCount} / ${st.limit} · ${
                            st.manualClosed
                              ? 'مغلق يدوياً'
                              : st.isFull
                              ? 'مكتمل العدد'
                              : `متبقي ${st.remaining}`
                          }`
                        : `Booked: ${st.bookedCount} / ${st.limit} · ${
                            st.manualClosed
                              ? 'Locked'
                              : st.isFull
                              ? 'Full'
                              : `${st.remaining} left`
                          }`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`doc-cap-${cId}`}
                      className="text-[11px] font-semibold text-stone-600 dark:text-stone-300"
                    >
                      {isAr ? 'الحد:' : 'Max:'}
                    </label>
                    <input
                      id={`doc-cap-${cId}`}
                      type="number"
                      min={1}
                      max={100}
                      value={st.limit}
                      onChange={(e) =>
                        handleCapacityLimitChange(cId, Number(e.target.value) || 1)
                      }
                      className="w-16 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-center font-mono text-xs font-bold text-stone-900 tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleBookingLock(cId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        st.manualClosed
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {st.manualClosed ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          <span>{isAr ? 'فتح الحجز' : 'Unlock'}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>{isAr ? 'قفل الحجز' : 'Lock'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Ready To Enter Section */}
      <section className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col justify-between gap-2 border-b border-stone-100 pb-4 sm:flex-row sm:items-center dark:border-stone-800">
          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {isAr
                ? 'الحالات الجاهزة للدخول الآن (من تجهيز الاستقبال)'
                : 'Patients Ready for Examination'}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {isAr
                ? 'بضغطة واحدة يمكنك استعراض ملف المريضة وبدء الكشف'
                : 'One-click access to patient file and digital prescription'}
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-600 tabular-nums dark:text-stone-400">
            {isAr
              ? `إجمالي اليوم: ${todayStats.total} · انتظار: ${todayStats.waiting} · مكتمل: ${todayStats.completed}`
              : `Today: ${todayStats.total} · Waiting: ${todayStats.waiting} · Completed: ${todayStats.completed}`}
          </span>
        </div>

        {readyOrActiveQueue.length === 0 ? (
          <div className="py-10 text-center">
            <Stethoscope className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
            <p className="mt-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
              {isAr
                ? 'لا توجد حالة محددة "جاهز للدخول" في هذه اللحظة'
                : 'No patients marked Ready right now'}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {readyOrActiveQueue.map((entry) => {
              const patient = patients.find((p) => p.id === entry.patientId);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-800/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#8A5E5A] dark:text-[#DFB6AE]">
                        {isAr ? CLINICS[entry.clinicId].shortName : CLINIC_SHORT_EN[entry.clinicId]}{' '}
                        · {entry.ticketNumber} ·{' '}
                        {entry.status === 'in_progress'
                          ? isAr
                            ? 'داخل الكشف'
                            : 'In Progress'
                          : entry.status === 'returning'
                          ? isAr
                            ? 'سيعود للدكتور'
                            : 'Returning'
                          : isAr
                          ? 'جاهز للدخول'
                          : 'Ready'}
                      </p>
                      <h4 className="mt-1 text-lg font-bold text-stone-900 dark:text-stone-100">
                        {entry.patientName}
                      </h4>
                      <p className="mt-0.5 text-xs text-stone-600 tabular-nums dark:text-stone-400">
                        {entry.patientFileNumber} ·{' '}
                        {isAr ? entry.visitType : VISIT_TYPE_EN[entry.visitType]}
                        {patient?.isPregnant && patient.currentPregnancyWeek
                          ? isAr
                            ? ` (الأسبوع ${patient.currentPregnancyWeek})`
                            : ` (Week ${patient.currentPregnancyWeek})`
                          : ''}
                      </p>
                    </div>

                    <a
                      href={`tel:${entry.patientPhone}`}
                      className="rounded-lg border border-stone-200 bg-white p-2 text-stone-600 hover:text-[#6E4E4E] dark:border-stone-600 dark:bg-stone-900 dark:text-stone-300"
                      title={entry.patientPhone}
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  </div>

                  {patient && patient.allergies.length > 0 && (
                    <p className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-400">
                      {isAr ? 'تنبيه حساسية: ' : 'Allergy Alert: '}
                      {patient.allergies.join('، ')}
                    </p>
                  )}

                  {entry.notes && (
                    <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                      {entry.notes}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-200/70 pt-3 dark:border-stone-700">
                    <button
                      type="button"
                      onClick={() => handleEnterConsult(entry)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                    >
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                      <span>{isAr ? 'فتح الملف وبدء الكشف' : 'Start Exam'}</span>
                    </button>
                    {permissions.canBuildPrescriptions && (
                      <button
                        type="button"
                        onClick={() => onStartPrescription(entry.patientId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 whitespace-nowrap"
                      >
                        <Pill className="h-3.5 w-3.5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                        <span>{isAr ? 'كتابة روشتة' : 'Write Rx'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleQueueQuickStatus(entry.id, 'completed')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isAr ? 'خلص ومشي' : 'Done'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQueueQuickStatus(entry.id, 'returning')}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{isAr ? 'هيرجع تاني' : 'Returning'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQueueQuickStatus(entry.id, 'cancelled')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:bg-stone-900 dark:text-rose-400 whitespace-nowrap"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCallPatientId(entry.patientId);
                        setQuickCallMode(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-200 whitespace-nowrap"
                    >
                      <span>{isAr ? 'عرض الملخص' : 'Summary'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
