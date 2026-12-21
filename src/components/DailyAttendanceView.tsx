import { useMemo, useState } from 'react';
import { Calendar, Download, FileSpreadsheet } from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import {
  CLINIC_SHORT_EN,
  Language,
  QUEUE_STATUS_EN,
  VISIT_TYPE_EN,
} from '../i18n/translations';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  QUEUE_STATUS_LABELS,
  QueueEntry,
  RolePermissions,
  UserRole,
  VisitType,
} from '../types/clinic';

interface DailyAttendanceViewProps {
  lang: Language;
  role: UserRole;
  permissions: RolePermissions;
  queue: QueueEntry[];
  onOpenPatientProfile: (patientId: string) => void;
}

export function DailyAttendanceView({
  lang,
  permissions,
  queue,
  onOpenPatientProfile,
}: DailyAttendanceViewProps) {
  const isAr = lang === 'ar';
  const allowedClinics =
    permissions.allowedClinics.length > 0 ? permissions.allowedClinics : (['clinic_1'] as ClinicId[]);
  const [dateFilter, setDateFilter] = useState<string>(TODAY_ISO);
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [clinicFilter, setClinicFilter] = useState<'all' | ClinicId>(
    allowedClinics.length > 1 ? 'all' : allowedClinics[0]
  );
  const [visitTypeFilter, setVisitTypeFilter] = useState<'all' | VisitType>('all');

  const activeClinicFilter =
    allowedClinics.length === 1 ? allowedClinics[0] : clinicFilter;

  const filteredRows = useMemo(() => {
    return queue.filter((row) => {
      const matchDate = showAllDates ? true : row.date === dateFilter;
      const matchAllowed = allowedClinics.includes(row.clinicId);
      const matchClinic =
        activeClinicFilter === 'all' ? true : row.clinicId === activeClinicFilter;
      const matchType =
        visitTypeFilter === 'all' ? true : row.visitType === visitTypeFilter;
      return matchDate && matchAllowed && matchClinic && matchType;
    });
  }, [queue, dateFilter, showAllDates, activeClinicFilter, visitTypeFilter, allowedClinics]);

  const breakdown = useMemo(() => {
    const activeRows = filteredRows.filter((r) => r.status !== 'cancelled');
    const total = activeRows.length;
    const kashf = activeRows.filter((r) => r.visitType === 'كشف').length;
    const istishara = activeRows.filter((r) => r.visitType === 'استشارة').length;
    const pregnancy = activeRows.filter(
      (r) => r.visitType === 'متابعة حمل' || r.isPregnancyFollowUp
    ).length;
    return { total, kashf, istishara, pregnancy };
  }, [filteredRows]);

  const handleExportCsv = () => {
    const headers = [
      'رقم التذكرة',
      'التاريخ',
      'الموعد المحدد',
      'وقت التسجيل',
      'العيادة',
      'اسم المريضة',
      'رقم الملف',
      'رقم الهاتف',
      'نوع الزيارة',
      'الحالة',
      'مصدر الحجز',
    ];

    const rows = filteredRows.map((r) => [
      r.ticketNumber,
      r.date,
      clinicService.formatAppointmentTime(r.appointmentTime, 'ar'),
      r.arrivalTime,
      CLINICS[r.clinicId].shortName,
      r.patientName,
      r.patientFileNumber,
      r.patientPhone,
      r.visitType,
      QUEUE_STATUS_LABELS[r.status],
      r.bookingSource === 'portal' ? 'بوابة المريض' : 'الاستقبال',
    ]);

    const csvString = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvString], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_${showAllDates ? 'all' : dateFilter}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr ? 'شيت الحضور اليومي' : 'Daily Attendance Sheet'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr
              ? 'حصر إجمالي المريضات وتفصيل حالات الكشف والاستشارة ومتابعة الحمل مع التصدير إلى Excel'
              : 'Filterable daily patient log with New Exam, Consultation & Pregnancy breakdown and CSV export'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredRows.length === 0}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#6E4E4E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#5A3E3E] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>{isAr ? 'تصدير CSV / Excel' : 'Export CSV / Excel'}</span>
        </button>
      </div>

      {/* Filters Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-stone-400" />
            <input
              type="date"
              disabled={showAllDates}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 tabular-nums disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={showAllDates}
              onChange={(e) => setShowAllDates(e.target.checked)}
              className="h-4 w-4 rounded text-[#6E4E4E]"
            />
            <span>{isAr ? 'عرض جميع التواريخ' : 'Show all dates'}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {allowedClinics.length > 1 && (
            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
              {(
                [
                  ['all', isAr ? 'كل العيادات' : 'All Clinics'],
                  ['clinic_1', isAr ? 'عيادة المعادي' : 'Maadi Clinic'],
                  ['clinic_2', isAr ? 'عيادة التجمع' : 'Tagamoa Clinic'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setClinicFilter(val)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    clinicFilter === val
                      ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
            {(
              [
                ['all', isAr ? 'الكل' : 'All'],
                ['كشف', isAr ? 'كشف' : 'Exam'],
                ['استشارة', isAr ? 'استشارة' : 'Consult'],
                ['متابعة حمل', isAr ? 'متابعة حمل' : 'Pregnancy'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setVisitTypeFilter(val)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  visitTypeFilter === val
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'إجمالي الحضور' : 'Total Attendance'}
          </span>
          <p className="mt-1 text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">
            {breakdown.total}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'حالات الكشف' : 'New Exams'}
          </span>
          <p className="mt-1 text-2xl font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
            {breakdown.kashf}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'حالات الاستشارة' : 'Consultations'}
          </span>
          <p className="mt-1 text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">
            {breakdown.istishara}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'متابعة الحمل' : 'Pregnancy Follow-up'}
          </span>
          <p className="mt-1 text-2xl font-bold text-[#B47971] tabular-nums">
            {breakdown.pregnancy}
          </p>
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        {filteredRows.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
            <p className="mt-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
              {isAr ? 'لا توجد سجلات حضور مطابقة' : 'No matching attendance records'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full text-sm ${isAr ? 'text-right' : 'text-left'}`}>
              <thead className="border-b border-stone-200 bg-stone-50 text-xs font-bold text-stone-600 dark:border-stone-800 dark:bg-stone-800/70 dark:text-stone-300">
                <tr>
                  <th className="px-4 py-3">{isAr ? 'التذكرة' : 'Ticket'}</th>
                  <th className="px-4 py-3">{isAr ? 'التاريخ والوقت' : 'Date & Time'}</th>
                  <th className="px-4 py-3">{isAr ? 'اسم المريضة' : 'Patient'}</th>
                  <th className="px-4 py-3">{isAr ? 'رقم الملف' : 'File #'}</th>
                  <th className="px-4 py-3">{isAr ? 'العيادة' : 'Clinic'}</th>
                  <th className="px-4 py-3">{isAr ? 'نوع الزيارة' : 'Visit Type'}</th>
                  <th className="px-4 py-3">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className={`transition-colors hover:bg-stone-50/70 dark:hover:bg-stone-800/40 ${
                      row.status === 'cancelled' ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-stone-900 tabular-nums dark:text-stone-100">
                      {row.ticketNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600 tabular-nums whitespace-nowrap dark:text-stone-400">
                      <span className="font-mono">{row.date}</span>
                      {row.appointmentTime ? (
                        <span className="font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                          {' '}
                          · {clinicService.formatAppointmentTime(row.appointmentTime, lang)}
                        </span>
                      ) : (
                        <span className="font-mono"> · {row.arrivalTime}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-900 dark:text-stone-100">
                      <button
                        type="button"
                        onClick={() => onOpenPatientProfile(row.patientId)}
                        className="hover:text-[#6E4E4E] hover:underline dark:hover:text-[#DFB6AE]"
                      >
                        {row.patientName}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                      {row.patientFileNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-700 whitespace-nowrap dark:text-stone-300">
                      {isAr ? CLINICS[row.clinicId].shortName : CLINIC_SHORT_EN[row.clinicId]}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                      {isAr ? row.visitType : VISIT_TYPE_EN[row.visitType]}
                    </td>
                    <td
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${
                        row.status === 'cancelled'
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {isAr ? QUEUE_STATUS_LABELS[row.status] : QUEUE_STATUS_EN[row.status]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
