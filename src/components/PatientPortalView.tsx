import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MapPin,
  Phone,
  Ticket,
} from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import { CLINIC_NAME_EN, Language, VISIT_TYPE_EN } from '../i18n/translations';
import { clinicService, VisitClassificationResult } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  DOCTOR_PROFILE,
  Patient,
  QueueEntry,
  VisitType,
} from '../types/clinic';
import { downloadQueueTicketA5Html } from '../utils/printHelper';
import { ClinicLogoImage } from './ClinicLogoMark';

const PATIENT_VISIT_OPTIONS: VisitType[] = ['كشف', 'متابعة حمل'];

interface PatientPortalViewProps {
  lang: Language;
  queue: QueueEntry[];
  onBookingCreated: () => void;
}

export function PatientPortalView({ lang, queue, onBookingCreated }: PatientPortalViewProps) {
  const isAr = lang === 'ar';
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [clinicId, setClinicId] = useState<ClinicId>('clinic_1');
  const [visitTypeSelection, setVisitTypeSelection] = useState<VisitType>('كشف');
  const [preferredDate, setPreferredDate] = useState(TODAY_ISO);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [confirmation, setConfirmation] = useState<{
    patient: Patient;
    queueEntry: QueueEntry;
    classification?: VisitClassificationResult;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const clinic1Capacity = useMemo(() => {
    void queue;
    return clinicService.getClinicDayCapacityStatus('clinic_1', preferredDate || TODAY_ISO);
  }, [queue, preferredDate]);

  const clinic2Capacity = useMemo(() => {
    void queue;
    return clinicService.getClinicDayCapacityStatus('clinic_2', preferredDate || TODAY_ISO);
  }, [queue, preferredDate]);

  const selectedCapacity = clinicId === 'clinic_1' ? clinic1Capacity : clinic2Capacity;

  const clinic1NextSlot = useMemo(() => {
    void queue;
    return clinicService.getNextSlotTime('clinic_1', preferredDate || TODAY_ISO);
  }, [queue, preferredDate]);

  const clinic2NextSlot = useMemo(() => {
    void queue;
    return clinicService.getNextSlotTime('clinic_2', preferredDate || TODAY_ISO);
  }, [queue, preferredDate]);

  const availableTimeSlots = useMemo(() => {
    void queue;
    return clinicService.getDayTimeSlots(clinicId, preferredDate || TODAY_ISO);
  }, [queue, clinicId, preferredDate]);

  // Keep selectedTime pointing at an available slot whenever clinic/date/bookings change
  useEffect(() => {
    const stillFree = availableTimeSlots.find((s) => s.time === selectedTime && !s.isBooked);
    if (!stillFree) {
      const firstOpen = availableTimeSlots.find((s) => !s.isBooked);
      setSelectedTime(firstOpen ? firstOpen.time : '');
    }
  }, [availableTimeSlots, selectedTime]);

  const selectedNextSlot =
    selectedTime || (clinicId === 'clinic_1' ? clinic1NextSlot : clinic2NextSlot);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCapacity.isClosed) {
      setErrorMsg(
        isAr
          ? 'عذراً، الحجز مغلق حالياً لهذه العيادة في هذا التاريخ. يمكنك اختيار تاريخ آخر أو التبديل للعيادة الأخرى.'
          : 'Sorry, bookings for this clinic are closed on this date. Please select another date or clinic.'
      );
      return;
    }
    if (fullName.trim().length < 3) {
      setErrorMsg(
        isAr ? 'يرجى إدخال الاسم بالكامل بشكل صحيح.' : 'Please enter your full name.'
      );
      return;
    }
    if (phone.trim().length < 10) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال رقم هاتف صحيح مكون من 10-11 رقماً.'
          : 'Please enter a valid phone number.'
      );
      return;
    }

    try {
      setErrorMsg(null);
      const res = clinicService.submitSelfBooking({
        fullName,
        phone,
        clinicId,
        visitTypeSelection,
        preferredDate,
        preferredTime: selectedNextSlot || undefined,
        notes,
      });
      setConfirmation(res);
      onBookingCreated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إتمام الحجز');
    }
  };

  const handleDownloadTicket = () => {
    if (!confirmation) return;
    downloadQueueTicketA5Html({
      patient: confirmation.patient,
      queueEntry: confirmation.queueEntry,
      formattedTime: clinicService.formatAppointmentTime(
        confirmation.queueEntry.appointmentTime,
        lang
      ),
      isAutoConsultation: confirmation.classification?.isAutoConsultation,
      lastExamDate: confirmation.classification?.lastExamDate,
    });
  };

  const handleNewBooking = () => {
    setConfirmation(null);
    setFullName('');
    setPhone('');
    setNotes('');
    setErrorMsg(null);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Clinic Hero Header with Prominent Logo */}
      <section className="no-print rounded-xl border border-stone-200 bg-white p-6 sm:p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <ClinicLogoImage size="lg" className="shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#B47971]">
                {isAr
                  ? `بوابة الحجز الإلكتروني · ${DOCTOR_PROFILE.tagline}`
                  : `Online Booking Portal · ${DOCTOR_PROFILE.taglineEn}`}
              </p>
              <h2 className="mt-1 text-xl font-bold text-stone-900 sm:text-2xl dark:text-stone-100">
                {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
              </h2>
              <p className="mt-1 text-xs font-semibold text-stone-700 dark:text-stone-300">
                {isAr
                  ? DOCTOR_PROFILE.title
                  : 'Consultant & Assistant Professor of Obstetrics & Gynecology'}
              </p>
              <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                {isAr ? DOCTOR_PROFILE.qualifications : 'M.D Cairo University · ESHRE · MRCOG'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs text-stone-600 sm:grid-cols-2 md:w-96 dark:text-stone-300">
            {(['clinic_1', 'clinic_2'] as ClinicId[]).map((cId) => (
              <div
                key={cId}
                className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/70"
              >
                <p className="font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                  {isAr ? CLINICS[cId].shortName : CLINIC_NAME_EN[cId]}
                </p>
                <p className="mt-1 leading-relaxed">
                  {isAr ? CLINICS[cId].address : CLINICS[cId].addressEn}
                </p>
                <p className="mt-1.5 font-mono font-semibold text-stone-900 tabular-nums dark:text-stone-100">
                  {CLINICS[cId].phone}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {confirmation ? (
        <section className="rounded-xl border border-[#D4B7B2] bg-white p-6 sm:p-8 print-only-container dark:border-stone-800 dark:bg-stone-900">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF1EF] text-[#6E4E4E] dark:bg-[#3A2828] dark:text-[#DFB6AE]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-xl font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'تم تأكيد حجز الموعد بنجاح' : 'Appointment Confirmed'}
            </h3>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {isAr
                ? 'يرجى الاحتفاظ برقم الدور التالي وإبرازه لمكتب الاستقبال عند الوصول'
                : 'Please keep your queue ticket number and present it at clinic reception.'}
            </p>
          </div>

          <div className="mx-auto mt-6 max-w-lg rounded-xl border border-dashed border-[#C7A9A4] bg-stone-50 p-6 dark:border-stone-700 dark:bg-stone-800/70">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-700">
              <div>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'رقم الدور / المرجع' : 'Ticket / Queue #'}
                </span>
                <p className="mt-0.5 font-mono text-3xl font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                  {confirmation.queueEntry.ticketNumber}
                </p>
              </div>
              <div className="text-left">
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'رقم الملف الطبي' : 'File Number'}
                </span>
                <p className="mt-0.5 font-mono text-sm font-bold text-stone-900 tabular-nums dark:text-stone-100">
                  {confirmation.patient.fileNumber}
                </p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'اسم المريضة' : 'Patient Name'}
                </dt>
                <dd className="font-semibold text-stone-900 dark:text-stone-100">
                  {confirmation.patient.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'رقم الهاتف' : 'Phone'}
                </dt>
                <dd className="font-mono font-semibold text-stone-900 tabular-nums dark:text-stone-100">
                  {confirmation.patient.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'العيادة' : 'Clinic'}
                </dt>
                <dd className="font-semibold text-stone-900 dark:text-stone-100">
                  {isAr
                    ? CLINICS[confirmation.queueEntry.clinicId].name
                    : CLINIC_NAME_EN[confirmation.queueEntry.clinicId]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'تاريخ الموعد' : 'Date'}
                </dt>
                <dd className="font-mono font-semibold text-stone-900 tabular-nums dark:text-stone-100">
                  {confirmation.queueEntry.date}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'الموعد المتوقع للدخول' : 'Estimated Appointment Time'}
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    {isAr
                      ? `الساعة ${clinicService.formatAppointmentTime(
                          confirmation.queueEntry.appointmentTime,
                          'ar'
                        )}`
                      : clinicService.formatAppointmentTime(
                          confirmation.queueEntry.appointmentTime,
                          'en'
                        )}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'نوع الزيارة' : 'Visit Type'}
                </dt>
                <dd className="font-semibold text-[#6E4E4E] dark:text-[#DFB6AE]">
                  {isAr
                    ? confirmation.queueEntry.visitType
                    : VISIT_TYPE_EN[confirmation.queueEntry.visitType]}
                  {confirmation.classification?.isAutoConsultation && (
                    <span className="mt-0.5 block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      {isAr
                        ? `تم احتسابها استشارة تلقائياً (آخر كشف بتاريخ ${confirmation.classification.lastExamDate} خلال 14 يوماً)`
                        : `Auto-classified as follow-up consultation (last exam: ${confirmation.classification.lastExamDate})`}
                    </span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'العنوان' : 'Address'}
                </dt>
                <dd className="text-xs text-stone-700 dark:text-stone-300">
                  {isAr
                    ? CLINICS[confirmation.queueEntry.clinicId].address
                    : CLINICS[confirmation.queueEntry.clinicId].addressEn}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-bold leading-relaxed text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <p>
                {isAr
                  ? 'تنبيه هام: في حال فوات موعد دوركم، سيتم انتظار حالتين ثم الدخول مباشرةً بعدهما.'
                  : 'Important Notice: If you miss your scheduled turn, please wait for two patients and you will be seen immediately after them.'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 no-print">
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C7A9A4] bg-[#FAF1EF] px-4 py-2.5 text-sm font-semibold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:border-[#7B5656] dark:bg-[#3A2828] dark:text-[#DFB6AE]"
            >
              <Download className="h-4 w-4" />
              <span>{isAr ? 'تنزيل التذكرة للطباعة' : 'Download Ticket'}</span>
            </button>
            <button
              type="button"
              onClick={handleNewBooking}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6E4E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5A3E3E]"
            >
              <Ticket className="h-4 w-4" />
              <span>{isAr ? 'حجز موعد آخر' : 'Book Another'}</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8 dark:border-stone-800 dark:bg-stone-900">
          <div className="border-b border-stone-100 pb-4 dark:border-stone-800">
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'نموذج حجز موعد جديد' : 'Book an Appointment'}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {isAr
                ? 'املائي البيانات التالية وسيتم إدراج اسمك مباشرة في جدول استقبال الفرع المختار.'
                : 'Fill in your details below to receive an immediate queue reference number.'}
            </p>
          </div>

          {selectedCapacity.isClosed && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              <Lock className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p>
                  {isAr
                    ? 'الحجز مغلق حالياً لهذا الفرع في هذا التاريخ'
                    : 'Bookings are closed for this branch on the selected date'}
                </p>
                <p className="mt-1 text-xs font-normal">
                  {isAr
                    ? 'يمكنك اختيار تاريخ آخر أو التبديل إلى الفرع الآخر.'
                    : 'Please pick another date or switch to the other clinic branch.'}
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  {isAr ? 'الاسم بالكامل *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAr ? 'الاسم الثلاثي' : 'Your full name'}
                  className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  {isAr ? 'رقم الهاتف (واتساب) *' : 'Phone Number *'}
                </label>
                <div className="relative mt-1.5">
                  <Phone className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-stone-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010xxxxxxxx"
                    className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pr-9 pl-3 text-sm text-stone-900 tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                {isAr ? 'اختر الفرع *' : 'Preferred Clinic *'}
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['clinic_1', 'clinic_2'] as ClinicId[]).map((id) => {
                  const info = CLINICS[id];
                  const active = clinicId === id;
                  const cap = id === 'clinic_1' ? clinic1Capacity : clinic2Capacity;
                  const nextSlot = id === 'clinic_1' ? clinic1NextSlot : clinic2NextSlot;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setClinicId(id)}
                      className={`flex flex-col items-start rounded-xl border p-4 text-right transition-colors ${
                        active
                          ? 'border-[#6E4E4E] bg-[#FAF1EF] dark:border-[#B47971] dark:bg-[#3A2828]'
                          : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:hover:bg-stone-700'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          {isAr ? info.name : CLINIC_NAME_EN[id]}
                        </span>
                        <MapPin
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#6E4E4E] dark:text-[#DFB6AE]' : 'text-stone-400'
                          }`}
                        />
                      </div>
                      <span className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                        {isAr ? info.workingHours : info.workingHoursEn}
                      </span>
                      <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold ${
                            cap.isClosed
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {cap.isClosed
                            ? isAr
                              ? 'الحجز مغلق لهذا اليوم'
                              : 'Booking Closed'
                            : isAr
                            ? 'متاح للحجز'
                            : 'Open for Booking'}
                        </span>
                        {!cap.isClosed && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                            <Clock className="h-3.5 w-3.5" />
                            <span>
                              {isAr
                                ? `أقرب موعد: ${clinicService.formatAppointmentTime(nextSlot, 'ar')}`
                                : `Next: ${clinicService.formatAppointmentTime(nextSlot, 'en')}`}
                            </span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  {isAr ? 'نوع الزيارة *' : 'Visit Type *'}
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {PATIENT_VISIT_OPTIONS.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setVisitTypeSelection(type)}
                      className={`rounded-lg border py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        visitTypeSelection === type
                          ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {isAr ? type : VISIT_TYPE_EN[type]}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500 dark:text-stone-400">
                  {isAr
                    ? 'يقوم النظام تلقائياً باحتساب "كشف" كـ "استشارة" إذا كان آخر كشف للمريضة خلال ١٤ يوماً.'
                    : 'If your last exam was within 14 days, the system automatically classifies "Exam" as a Consultation.'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                  {isAr ? 'التاريخ المفضل *' : 'Preferred Date *'}
                </label>
                <div className="relative mt-2">
                  <Calendar className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="date"
                    required
                    min={TODAY_ISO}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pr-9 pl-3 text-sm text-stone-900 tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Time Slot Picker (10-min intervals starting 5:00 PM) */}
            {!selectedCapacity.isClosed && availableTimeSlots.some((s) => !s.isBooked) && (
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200">
                  <Clock className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                  <span>
                    {isAr
                      ? 'اختاري الوقت المناسب للدخول (فاصل ١٠ دقائق بين كل دور) *'
                      : 'Choose an Available Time Slot (10-min intervals) *'}
                  </span>
                </label>
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {availableTimeSlots.map((slot) => {
                    const isPicked = selectedNextSlot === slot.time && !slot.isBooked;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={slot.isBooked}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`rounded-lg border px-2 py-2 text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                          slot.isBooked
                            ? 'cursor-not-allowed border-stone-100 bg-stone-100 text-stone-400 line-through dark:border-stone-800 dark:bg-stone-900 dark:text-stone-600'
                            : isPicked
                            ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white shadow-sm'
                            : 'border-stone-200 bg-white text-stone-800 hover:border-[#B47971] hover:bg-[#FAF1EF] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
                        }`}
                      >
                        {clinicService.formatAppointmentTime(slot.time, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                {isAr ? 'سبب الزيارة أو ملاحظات إضافية (اختياري)' : 'Additional Notes (Optional)'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isAr
                    ? 'مثال: متابعة حمل في الشهر السابع، أو استشارة حول نتائج تحاليل...'
                    : 'e.g., 7th month pregnancy checkup or lab review...'
                }
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>

            {/* Estimated Appointment Slot Preview & Classical Arabic Late-Arrival Notice */}
            <div className="space-y-3 rounded-xl border border-[#D4B7B2] bg-[#FAF1EF]/70 p-4 dark:border-[#7B5656] dark:bg-[#3A2828]/40">
              {!selectedCapacity.isClosed && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      {isAr ? 'الموعد المتوقع لدوركم:' : 'Your Estimated Appointment Time:'}
                    </span>
                  </div>
                  <span className="rounded-lg border border-[#C7A9A4] bg-white px-3 py-1 text-sm font-bold text-[#6E4E4E] tabular-nums dark:border-[#7B5656] dark:bg-stone-900 dark:text-[#E5C4BE]">
                    {isAr
                      ? `الساعة ${clinicService.formatAppointmentTime(selectedNextSlot, 'ar')}`
                      : clinicService.formatAppointmentTime(selectedNextSlot, 'en')}
                  </span>
                </div>
              )}
              <p className="text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                {isAr
                  ? 'يُحدَّد فاصل زمني قدره ١٠ دقائق بين كل دور والآخر (٦ حالات في الساعة) حرصاً على راحة المريضات وتقليل وقت الانتظار.'
                  : 'Appointments are spaced 10 minutes apart (6 patients per hour) to minimize waiting time.'}
              </p>
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold leading-relaxed text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  {isAr
                    ? 'في حال فوات موعد دوركم، سيتم انتظار حالتين ثم الدخول مباشرةً بعدهما.'
                    : 'If you miss your scheduled turn, please wait for two patients and you will be seen immediately after them.'}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={selectedCapacity.isClosed}
              className="w-full rounded-lg bg-[#6E4E4E] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#5A3E3E] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 dark:disabled:bg-stone-800 dark:disabled:text-stone-500 sm:w-auto"
            >
              {selectedCapacity.isClosed
                ? isAr
                  ? 'الحجز مغلق حالياً'
                  : 'Booking Closed'
                : isAr
                ? 'تأكيد الحجز وإصدار رقم الدور'
                : 'Confirm Booking & Get Ticket'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
