import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileUp,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import {
  CLINIC_NAME_EN,
  CLINIC_SHORT_EN,
  Language,
  QUEUE_STATUS_EN,
  VISIT_TYPE_EN,
} from '../i18n/translations';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  DOCUMENT_CATEGORIES,
  DocumentCategory,
  Patient,
  QUEUE_STATUS_LABELS,
  QueueEntry,
  QueueStatus,
  RolePermissions,
  UserRole,
  VISIT_TYPES,
  VisitType,
} from '../types/clinic';

interface ReceptionQueueViewProps {
  lang: Language;
  role: UserRole;
  permissions: RolePermissions;
  patients: Patient[];
  queue: QueueEntry[];
  onDataChanged: () => void;
  onOpenPatientProfile: (patientId: string) => void;
}

export function ReceptionQueueView({
  lang,
  role,
  permissions,
  patients,
  queue,
  onDataChanged,
  onOpenPatientProfile,
}: ReceptionQueueViewProps) {
  const isAr = lang === 'ar';
  const allowedClinics =
    permissions.allowedClinics.length > 0 ? permissions.allowedClinics : (['clinic_1'] as ClinicId[]);
  const [selectedClinic, setSelectedClinic] = useState<ClinicId>(allowedClinics[0]);

  useEffect(() => {
    if (!allowedClinics.includes(selectedClinic)) {
      setSelectedClinic(allowedClinics[0]);
    }
  }, [allowedClinics, selectedClinic]);

  const activeClinic: ClinicId = allowedClinics.includes(selectedClinic)
    ? selectedClinic
    : allowedClinics[0];

  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [statusFilter, setStatusFilter] = useState<'all' | QueueStatus>('all');
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [visitType, setVisitType] = useState<VisitType>('كشف');
  const [notes, setNotes] = useState('');

  // New patient inline fields
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAge, setNewAge] = useState('28');
  const [newPregnant, setNewPregnant] = useState(false);
  const [newPregWeek, setNewPregWeek] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Quick upload modal state
  const [uploadTargetPatient, setUploadTargetPatient] = useState<Patient | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<DocumentCategory>('ملف ورقي قديم');
  const [docSummary, setDocSummary] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  const clinicQueue = useMemo(
    () => queue.filter((q) => q.clinicId === activeClinic && q.date === selectedDate),
    [queue, activeClinic, selectedDate]
  );

  const selectedDayCapacity = useMemo(() => {
    void queue;
    return clinicService.getClinicDayCapacityStatus(activeClinic, selectedDate);
  }, [queue, activeClinic, selectedDate]);

  const nextSlotTime = useMemo(() => {
    void queue;
    return clinicService.getNextSlotTime(activeClinic, selectedDate);
  }, [queue, activeClinic, selectedDate]);

  const filteredQueue = useMemo(() => {
    if (statusFilter === 'all') return clinicQueue;
    return clinicQueue.filter((q) => q.status === statusFilter);
  }, [clinicQueue, statusFilter]);

  const counts = useMemo(() => {
    const activeEntries = clinicQueue.filter((q) => q.status !== 'cancelled');
    const total = activeEntries.length;
    const waiting = clinicQueue.filter((q) => q.status === 'waiting').length;
    const ready = clinicQueue.filter((q) => q.status === 'ready').length;
    const inProgress = clinicQueue.filter((q) => q.status === 'in_progress').length;
    const returning = clinicQueue.filter((q) => q.status === 'returning').length;
    const completed = clinicQueue.filter((q) => q.status === 'completed').length;
    const cancelled = clinicQueue.filter((q) => q.status === 'cancelled').length;
    const kashf = activeEntries.filter((q) => q.visitType === 'كشف').length;
    const istishara = activeEntries.filter((q) => q.visitType === 'استشارة').length;
    const pregnancy = activeEntries.filter(
      (q) => q.visitType === 'متابعة حمل' || q.isPregnancyFollowUp
    ).length;
    return {
      total,
      waiting,
      ready,
      inProgress,
      returning,
      completed,
      cancelled,
      kashf,
      istishara,
      pregnancy,
    };
  }, [clinicQueue]);

  const matchingPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return patients.slice(0, 8);
    return patients
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.fileNumber.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [patients, patientSearch]);

  const selectedPatient14DayHint = useMemo(() => {
    if (mode !== 'existing' || !selectedPatientId) return null;
    const res = clinicService.classifyVisitType({
      patientId: selectedPatientId,
      requestedType: 'كشف',
      targetDate: selectedDate,
    });
    return res.isAutoConsultation ? res : null;
  }, [mode, selectedPatientId, selectedDate]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCapacityUpdate = (limit: number, manualClosed?: boolean) => {
    if (Number.isNaN(limit) || limit < 1) return;
    clinicService.setClinicDateCapacity(activeClinic, selectedDate, limit, manualClosed);
    onDataChanged();
  };

  const handleAddToQueue = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDayCapacity.isClosed) {
      showToast(
        isAr
          ? 'تم إغلاق الحجز أو استيفاء الحد الأقصى للحالات في هذا التاريخ. يمكن رفع الحد الأقصى من لوحة السعة أعلاه.'
          : 'Capacity reached or booking closed for this date. Raise the limit above to add more.'
      );
      return;
    }
    let targetPatientId = selectedPatientId;

    if (mode === 'new') {
      if (!newName.trim() || !newPhone.trim()) {
        showToast(
          isAr ? 'يرجى إدخال اسم المريضة ورقم الهاتف أولاً.' : 'Please enter patient name and phone.'
        );
        return;
      }
      const created = clinicService.createPatient({
        fullName: newName.trim(),
        phone: newPhone.trim(),
        age: Number(newAge) || 28,
        isPregnant: newPregnant || visitType === 'متابعة حمل',
        currentPregnancyWeek: newPregnant && newPregWeek ? Number(newPregWeek) : undefined,
        chronicConditions: [],
        allergies: [],
      });
      targetPatientId = created.id;
      setNewName('');
      setNewPhone('');
      setNewAge('28');
      setNewPregnant(false);
      setNewPregWeek('');
    } else if (!targetPatientId) {
      showToast(
        isAr
          ? 'يرجى اختيار مريضة من القائمة أو التبديل إلى "مريضة جديدة".'
          : 'Please select a patient or switch to New Patient.'
      );
      return;
    }

    const entry = clinicService.addToQueue({
      patientId: targetPatientId,
      clinicId: activeClinic,
      visitType,
      isPregnancyFollowUp: visitType === 'متابعة حمل',
      bookingSource: 'reception',
      date: selectedDate,
      notes: notes.trim() || undefined,
    });

    setNotes('');
    setSelectedPatientId('');
    setPatientSearch('');
    onDataChanged();
    const slotText = clinicService.formatAppointmentTime(entry.appointmentTime, lang);
    showToast(
      isAr
        ? `تم تسجيل ${entry.patientName} يوم ${entry.date} · الدور ${entry.ticketNumber} · الساعة ${slotText}`
        : `Registered ${entry.patientName} on ${entry.date} · Ticket ${entry.ticketNumber} · ${slotText}`
    );
  };

  const handleStatusChange = (queueId: string, nextStatus: QueueStatus) => {
    clinicService.updateQueueStatus(queueId, nextStatus);
    onDataChanged();
    const label = isAr ? QUEUE_STATUS_LABELS[nextStatus] : QUEUE_STATUS_EN[nextStatus];
    showToast(isAr ? `تم تحديث حالة المريضة إلى: ${label}` : `Updated status to: ${label}`);
  };

  const handleWithdrawEntry = (entry: QueueEntry) => {
    clinicService.updateQueueStatus(entry.id, 'cancelled');
    onDataChanged();
    showToast(
      isAr
        ? `تم سحب وإلغاء دور المريضة ${entry.patientName} (${entry.ticketNumber})`
        : `Withdrew ${entry.patientName} from queue`
    );
  };

  const handleRemoveCancelledPermanently = (entry: QueueEntry) => {
    clinicService.removeFromQueue(entry.id);
    onDataChanged();
    showToast(
      isAr
        ? `تمت إزالة التذكرة ${entry.ticketNumber} من القائمة`
        : `Removed ticket ${entry.ticketNumber}`
    );
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTargetPatient || !docTitle.trim()) return;

    const finishUpload = (previewDataUrl?: string) => {
      const isImage = docFile?.type.startsWith('image/');
      clinicService.uploadPatientDocument({
        patientId: uploadTargetPatient.id,
        title: docTitle.trim(),
        category: docCategory,
        fileName: docFile ? docFile.name : `${docTitle.trim().slice(0, 20)}.pdf`,
        fileSize: docFile ? `${Math.max(1, Math.round(docFile.size / 1024))} KB` : '1.1 MB',
        fileType: isImage ? 'image' : 'pdf',
        previewDataUrl,
        summaryNote: docSummary.trim() || 'مستند مرفوع من مكتب الاستقبال.',
        uploadedBy:
          role === 'reception_1'
            ? 'استقبال عيادة المعادي'
            : role === 'reception_2'
            ? 'استقبال عيادة التجمع'
            : 'د. محمد أحمد بهاء الدين',
      });
      setUploadTargetPatient(null);
      setDocTitle('');
      setDocSummary('');
      setDocFile(null);
      onDataChanged();
      showToast(
        isAr ? 'تم رفع الملف وإضافته إلى أرشيف المريضة.' : 'Document archived successfully.'
      );
    };

    if (docFile) {
      const reader = new FileReader();
      reader.onload = () =>
        finishUpload(typeof reader.result === 'string' ? reader.result : undefined);
      reader.readAsDataURL(docFile);
    } else {
      finishUpload();
    }
  };

  const getNextAction = (entry: QueueEntry): { label: string; next: QueueStatus; style: string } | null => {
    if (entry.status === 'waiting') {
      return {
        label: isAr ? 'تجهيز للدخول' : 'Mark Ready',
        next: 'ready',
        style: 'bg-amber-600 text-white hover:bg-amber-700',
      };
    }
    if (entry.status === 'ready') {
      return {
        label: isAr ? 'دخول الكشف' : 'Start Exam',
        next: 'in_progress',
        style: 'bg-[#6E4E4E] text-white hover:bg-[#5A3E3E]',
      };
    }
    if (entry.status === 'returning') {
      return {
        label: isAr ? 'رجعت للدكتور' : 'Back to Doctor',
        next: 'ready',
        style: 'bg-amber-600 text-white hover:bg-amber-700',
      };
    }
    if (entry.status === 'in_progress') {
      return {
        label: isAr ? 'خلص الكشف ومشي' : 'Completed & Left',
        next: 'completed',
        style: 'bg-emerald-700 text-white hover:bg-emerald-800',
      };
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header & Clinic Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr ? 'تجهيز الدور والاستقبال اليومي' : 'Daily Queue & Reception'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr ? CLINICS[activeClinic].name : CLINIC_NAME_EN[activeClinic]} ·{' '}
            {isAr ? CLINICS[activeClinic].address : CLINICS[activeClinic].addressEn}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          {/* Date Picker for Viewing & Booking Any Date */}
          <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5 dark:border-stone-700 dark:bg-stone-900">
            <Calendar className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
            <input
              type="date"
              aria-label={isAr ? 'اختر تاريخ الدور والحجز' : 'Select Queue Date'}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent text-xs font-bold text-stone-900 tabular-nums focus:outline-none dark:text-stone-100"
            />
            {selectedDate !== TODAY_ISO && (
              <button
                type="button"
                onClick={() => setSelectedDate(TODAY_ISO)}
                className="rounded bg-[#FAF1EF] px-2 py-0.5 text-[11px] font-bold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:bg-[#3A2828] dark:text-[#DFB6AE]"
              >
                {isAr ? 'اليوم' : 'Today'}
              </button>
            )}
          </div>

          {allowedClinics.length > 1 && (
            <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-100 p-1 dark:border-stone-800 dark:bg-stone-900">
              {allowedClinics.map((cId) => (
                <button
                  key={cId}
                  type="button"
                  onClick={() => setSelectedClinic(cId)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeClinic === cId
                      ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-800 dark:text-[#DFB6AE]'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {isAr ? CLINICS[cId].shortName : CLINIC_SHORT_EN[cId]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daily Capacity & Booking Lock Strip */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-md border px-2.5 py-1 text-xs font-bold ${
              selectedDayCapacity.isClosed
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {selectedDayCapacity.isClosed
              ? isAr
                ? 'الحجز مغلق لهذا اليوم'
                : 'Booking Closed'
              : isAr
              ? 'الحجز مفتوح'
              : 'Booking Open'}
          </span>
          <p className="text-xs font-semibold text-stone-700 tabular-nums dark:text-stone-300">
            {isAr
              ? `تاريخ ${selectedDate}: المسجل ${selectedDayCapacity.bookedCount} من (${selectedDayCapacity.limit}) · المتاح: ${selectedDayCapacity.remaining}`
              : `${selectedDate}: Booked ${selectedDayCapacity.bookedCount} / ${selectedDayCapacity.limit} · Remaining: ${selectedDayCapacity.remaining}`}
          </p>
        </div>

        {permissions.canSetDailyCapacity && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="reception-daily-limit"
                className="text-xs font-semibold text-stone-600 dark:text-stone-400"
              >
                {isAr ? 'الحد الأقصى لهذا اليوم:' : 'Date Cap:'}
              </label>
              <input
                id="reception-daily-limit"
                type="number"
                min={1}
                max={100}
                value={selectedDayCapacity.limit}
                onChange={(e) =>
                  handleCapacityUpdate(Number(e.target.value), selectedDayCapacity.manualClosed)
                }
                className="w-20 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                handleCapacityUpdate(selectedDayCapacity.limit, !selectedDayCapacity.manualClosed)
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                selectedDayCapacity.manualClosed
                  ? 'bg-rose-700 text-white hover:bg-rose-800'
                  : 'border border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100'
              }`}
            >
              {selectedDayCapacity.manualClosed ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>{isAr ? 'فتح الحجز' : 'Unlock'}</span>
                </>
              ) : (
                <>
                  <Unlock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{isAr ? 'قفل الحجوزات' : 'Lock Bookings'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-[#D4B7B2] bg-[#FAF1EF] px-4 py-3 text-sm font-medium text-[#5C3D3D] dark:border-[#7B5656] dark:bg-stone-900 dark:text-[#E5C4BE]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold hover:underline"
          >
            {isAr ? 'إخفاء' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Daily Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'إجمالي الحالات النشطة' : 'Active Total'}
          </span>
          <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">
            {counts.total}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {isAr
              ? `كشف ${counts.kashf} · استشارة ${counts.istishara}`
              : `Exam ${counts.kashf} · Consult ${counts.istishara}`}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'في الانتظار / سيعود' : 'Waiting / Returning'}
          </span>
          <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">
            {counts.waiting + counts.returning}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {isAr
              ? `انتظار ${counts.waiting} · سيعود ${counts.returning}`
              : `Wait ${counts.waiting} · Return ${counts.returning}`}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {isAr ? 'جاهز للدخول / بالكشف' : 'Ready / In Progress'}
          </span>
          <p className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-400">
            {counts.ready + counts.inProgress}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {isAr
              ? `جاهز ${counts.ready} · بالكشف ${counts.inProgress}`
              : `Ready ${counts.ready} · Active ${counts.inProgress}`}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-[#6E4E4E] dark:text-[#DFB6AE]">
            {isAr ? 'انتهى وغادر / ملغي' : 'Completed / Cancelled'}
          </span>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {counts.completed}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {isAr
              ? `متابعة حمل ${counts.pregnancy} · ملغي ${counts.cancelled}`
              : `Pregnancy ${counts.pregnancy} · Cancelled ${counts.cancelled}`}
          </p>
        </div>
      </div>

      {/* Main Split: Registration Form + Live Queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Registration Form */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 lg:col-span-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'إضافة مريضة إلى الدور' : 'Add Patient to Queue'}
            </h3>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {isAr ? CLINICS[activeClinic].shortName : CLINIC_SHORT_EN[activeClinic]}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'existing'
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>{isAr ? 'مريضة مسجلة' : 'Existing Patient'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'new'
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{isAr ? 'مريضة جديدة' : 'New Patient'}</span>
            </button>
          </div>

          <form onSubmit={handleAddToQueue} className="mt-4 space-y-4">
            {mode === 'existing' ? (
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'ابحث عن المريضة (الاسم / الهاتف / الملف)' : 'Search Patient'}
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    placeholder={isAr ? 'مثال: نورهان أو 0101...' : 'Name, phone, or file #...'}
                    className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2 pr-9 pl-3 text-sm text-stone-900 focus:border-[#7B5656] focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
                <div className="mt-2 max-h-44 divide-y divide-stone-100 overflow-y-auto rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-700">
                  {matchingPatients.length === 0 ? (
                    <p className="p-3 text-center text-xs text-stone-500">
                      {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching records.'}
                    </p>
                  ) : (
                    matchingPatients.map((p) => {
                      const isSelected = selectedPatientId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPatientId(p.id);
                            if (p.isPregnant) {
                              setVisitType('متابعة حمل');
                            } else {
                              const cls = clinicService.classifyVisitType({
                                patientId: p.id,
                                requestedType: 'كشف',
                                targetDate: selectedDate,
                              });
                              setVisitType(cls.visitType);
                            }
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2 text-right transition-colors ${
                            isSelected
                              ? 'bg-[#FAF1EF] text-[#5C3D3D] dark:bg-[#3A2828] dark:text-[#E5C4BE]'
                              : 'hover:bg-stone-50 dark:hover:bg-stone-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                              {p.fullName}
                            </p>
                            <p className="text-xs text-stone-500 tabular-nums dark:text-stone-400">
                              {p.fileNumber} · {p.phone}
                            </p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
                {selectedPatient14DayHint && (
                  <p className="mt-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
                    {isAr
                      ? `ملاحظة الـ 14 يوم: آخر كشف للمريضة كان بتاريخ ${selectedPatient14DayHint.lastExamDate} (خلال ${selectedPatient14DayHint.daysSinceLastExam} يوم) — يُحسب استشارة.`
                      : `14-day rule: Last exam on ${selectedPatient14DayHint.lastExamDate} (${selectedPatient14DayHint.daysSinceLastExam}d ago) — qualifies for Consultation.`}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'الاسم بالكامل *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {isAr ? 'رقم الهاتف *' : 'Phone *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {isAr ? 'العمر' : 'Age'}
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={75}
                      value={newAge}
                      onChange={(e) => setNewAge(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 dark:border-stone-700 dark:bg-stone-800">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={newPregnant}
                      onChange={(e) => {
                        setNewPregnant(e.target.checked);
                        if (e.target.checked) setVisitType('متابعة حمل');
                      }}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'حامل حالياً' : 'Currently Pregnant'}</span>
                  </label>
                  {newPregnant && (
                    <input
                      type="number"
                      min={4}
                      max={42}
                      value={newPregWeek}
                      onChange={(e) => setNewPregWeek(e.target.value)}
                      placeholder={isAr ? 'أسبوع الحمل' : 'Week'}
                      className="w-24 rounded border border-stone-200 bg-white px-2 py-1 text-xs tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                  )}
                </div>
              </div>
            )}

            {/* 3-Option Visit Type Selector: كشف / استشارة / متابعة حمل */}
            <div>
              <span className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                {isAr ? 'نوع الزيارة *' : 'Visit Type *'}
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {VISIT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setVisitType(type)}
                    className={`rounded-lg border py-2.5 px-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      visitType === type
                        ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    {isAr ? type : VISIT_TYPE_EN[type]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                {isAr ? 'ملاحظات الاستقبال (اختياري)' : 'Reception Notes (Optional)'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isAr ? 'مثال: أحضرت تحاليل حديثة' : 'e.g., Brought recent labs'}
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>

            {/* Booking Date & Next 10-Min Slot Preview inside Form */}
            <div className="rounded-lg border border-[#D4B7B2] bg-[#FAF1EF]/70 px-3 py-2.5 text-xs dark:border-[#7B5656] dark:bg-[#3A2828]/40 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="queue-booking-date"
                  className="font-semibold text-stone-700 dark:text-stone-300"
                >
                  {isAr ? 'تاريخ الحجز:' : 'Booking Date:'}
                </label>
                <input
                  id="queue-booking-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="rounded border border-stone-200 bg-white px-2 py-1 text-xs font-bold tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6E4E4E] dark:text-[#DFB6AE]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  {isAr ? 'موعد الدور القادم (١٠ دقائق/حالة):' : 'Next 10-min slot:'}
                </span>
                <span className="font-bold tabular-nums">
                  {clinicService.formatAppointmentTime(nextSlotTime, lang)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6E4E4E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5A3E3E]"
            >
              <Plus className="h-4 w-4" />
              <span>
                {selectedDate === TODAY_ISO
                  ? isAr
                    ? 'إضافة إلى قائمة الدور'
                    : 'Add to Queue'
                  : isAr
                  ? `حجز ليوم ${selectedDate}`
                  : `Book for ${selectedDate}`}
              </span>
            </button>
          </form>
        </section>

        {/* Live Queue Management */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 lg:col-span-8 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center dark:border-stone-800">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {isAr ? 'قائمة الانتظار المباشرة والتحكم بالحالات' : 'Live Clinic Queue & Status Controls'}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {isAr
                  ? 'تحديد دخول الكشف، عودة للدكتور، إنهاء ومغادرة، أو سحب وإلغاء الملف من الدور'
                  : 'Track ready, in exam, returning to doctor, completed, or cancelled/withdrawn'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
              {(
                [
                  ['all', isAr ? 'الكل' : 'All'],
                  ['waiting', isAr ? 'انتظار' : 'Waiting'],
                  ['ready', isAr ? 'جاهز' : 'Ready'],
                  ['in_progress', isAr ? 'بالكشف' : 'In Exam'],
                  ['returning', isAr ? 'سيعود للدكتور' : 'Returning'],
                  ['completed', isAr ? 'خلص ومشي' : 'Completed'],
                  ['cancelled', isAr ? 'ملغي / مسحوب' : 'Cancelled'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === key
                      ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
              <p className="mt-3 text-sm font-semibold text-stone-700 dark:text-stone-300">
                {isAr ? 'لا توجد حالات في هذا التصنيف حالياً' : 'No patients in this status'}
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
              {filteredQueue.map((entry) => {
                const action = getNextAction(entry);
                const linkedPatient = patients.find((p) => p.id === entry.patientId);

                return (
                  <div
                    key={entry.id}
                    className={`flex flex-col justify-between gap-4 py-4 first:pt-2 last:pb-2 ${
                      entry.status === 'cancelled' ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 font-mono text-sm font-bold text-stone-900 tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100">
                          {entry.ticketNumber}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() => onOpenPatientProfile(entry.patientId)}
                              className="text-base font-bold text-stone-900 hover:text-[#6E4E4E] hover:underline dark:text-stone-100 dark:hover:text-[#DFB6AE]"
                            >
                              {entry.patientName}
                            </button>
                            <span className="text-xs text-stone-400">·</span>
                            <span className="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                              {entry.patientFileNumber}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-stone-400">
                            <span className="font-semibold text-[#6E4E4E] dark:text-[#DFB6AE]">
                              {isAr ? entry.visitType : VISIT_TYPE_EN[entry.visitType]}
                            </span>
                            {entry.appointmentTime && (
                              <>
                                <span className="mx-1.5 text-stone-300 dark:text-stone-600">·</span>
                                <span className="inline-flex items-center gap-1 font-bold text-stone-900 dark:text-stone-100">
                                  <Clock className="inline h-3 w-3 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                                  {isAr
                                    ? `الموعد ${clinicService.formatAppointmentTime(
                                        entry.appointmentTime,
                                        'ar'
                                      )}`
                                    : clinicService.formatAppointmentTime(
                                        entry.appointmentTime,
                                        'en'
                                      )}
                                </span>
                              </>
                            )}
                            <span className="mx-1.5 text-stone-300 dark:text-stone-600">·</span>
                            <span>
                              {isAr ? `تسجيل ${entry.arrivalTime}` : `Logged ${entry.arrivalTime}`}
                            </span>
                            <span className="mx-1.5 text-stone-300 dark:text-stone-600">·</span>
                            <span>
                              {entry.bookingSource === 'portal'
                                ? isAr
                                  ? 'حجز أونلاين'
                                  : 'Online Portal'
                                : isAr
                                ? 'حجز استقبال'
                                : 'Reception'}
                            </span>
                          </p>
                          {entry.notes && (
                            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                              {entry.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Status Selector Dropdown */}
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={isAr ? 'تحديد حالة المريض' : 'Set Patient Status'}
                          value={entry.status}
                          onChange={(e) =>
                            handleStatusChange(entry.id, e.target.value as QueueStatus)
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${
                            entry.status === 'ready'
                              ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
                              : entry.status === 'in_progress'
                              ? 'border-[#D4B7B2] bg-[#FAF1EF] text-[#6E4E4E] dark:border-[#7B5656] dark:bg-[#3A2828] dark:text-[#E5C4BE]'
                              : entry.status === 'returning'
                              ? 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300'
                              : entry.status === 'completed'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : entry.status === 'cancelled'
                              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'border-stone-200 bg-stone-50 text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                          }`}
                        >
                          {(
                            [
                              'waiting',
                              'ready',
                              'in_progress',
                              'returning',
                              'completed',
                              'cancelled',
                            ] as QueueStatus[]
                          ).map((st) => (
                            <option key={st} value={st}>
                              {isAr ? QUEUE_STATUS_LABELS[st] : QUEUE_STATUS_EN[st]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Quick Action Buttons Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:pr-[72px]">
                      <div className="flex flex-wrap items-center gap-2">
                        {action && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry.id, action.next)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${action.style}`}
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>{action.label}</span>
                          </button>
                        )}

                        {(entry.status === 'in_progress' ||
                          entry.status === 'ready' ||
                          entry.status === 'completed') && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry.id, 'returning')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300 whitespace-nowrap"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{isAr ? 'هيرجع تاني للدكتور' : 'Returning to Doctor'}</span>
                          </button>
                        )}

                        {entry.status !== 'completed' && entry.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry.id, 'completed')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isAr ? 'خلص ومشي' : 'Done & Left'}</span>
                          </button>
                        )}

                        {entry.status !== 'cancelled' ? (
                          <button
                            type="button"
                            onClick={() => handleWithdrawEntry(entry)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:bg-stone-900 dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                            <span>{isAr ? 'سحب / إلغاء الكشف' : 'Withdraw / Cancel'}</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(entry.id, 'waiting')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{isAr ? 'إعادة للدور' : 'Restore to Queue'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCancelledPermanently(entry)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{isAr ? 'حذف من القائمة' : 'Remove'}</span>
                            </button>
                          </>
                        )}
                      </div>

                      {linkedPatient && (
                        <button
                          type="button"
                          onClick={() => setUploadTargetPatient(linkedPatient)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 whitespace-nowrap"
                        >
                          <FileUp className="h-3.5 w-3.5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                          <span>{isAr ? 'رفع ملف' : 'Upload PDF'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Upload Document Modal */}
      {uploadTargetPatient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'رفع ملف قديم / تحاليل إلى الأرشيف' : 'Upload Legacy File / Lab Report'}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {uploadTargetPatient.fullName} · {uploadTargetPatient.fileNumber}
            </p>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'عنوان المستند *' : 'Document Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as DocumentCategory)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                >
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-stone-600 dark:text-stone-300 file:ml-3 file:rounded-lg file:border-0 file:bg-[#FAF1EF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#6E4E4E]"
                />
              </div>

              <div>
                <textarea
                  rows={2}
                  value={docSummary}
                  onChange={(e) => setDocSummary(e.target.value)}
                  placeholder={isAr ? 'ملخص سريع...' : 'Quick summary...'}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadTargetPatient(null)}
                  className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-300"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                >
                  {isAr ? 'حفظ في الأرشيف' : 'Save to Archive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
