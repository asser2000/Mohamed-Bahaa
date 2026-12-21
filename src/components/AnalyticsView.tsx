import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarCheck2, TrendingUp } from 'lucide-react';
import { Language } from '../i18n/translations';
import { ClinicId, MedicalVisitRecord } from '../types/clinic';

interface AnalyticsViewProps {
  lang: Language;
  visits: MedicalVisitRecord[];
}

const ARABIC_DAYS = [
  { dayIndex: 6, label: 'السبت', labelEn: 'Sat' },
  { dayIndex: 0, label: 'الأحد', labelEn: 'Sun' },
  { dayIndex: 1, label: 'الإثنين', labelEn: 'Mon' },
  { dayIndex: 2, label: 'الثلاثاء', labelEn: 'Tue' },
  { dayIndex: 3, label: 'الأربعاء', labelEn: 'Wed' },
  { dayIndex: 4, label: 'الخميس', labelEn: 'Thu' },
];

const BAR_COLORS = ['#6E4E4E', '#8A5E5A', '#A8716A', '#B47971', '#C89288', '#DAB3AC'];

export function AnalyticsView({ lang, visits }: AnalyticsViewProps) {
  const isAr = lang === 'ar';
  const [clinicFilter, setClinicFilter] = useState<'all' | ClinicId>('all');

  const filteredVisits = useMemo(() => {
    if (clinicFilter === 'all') return visits;
    return visits.filter((v) => v.clinicId === clinicFilter);
  }, [visits, clinicFilter]);

  const diagnosesData = useMemo(() => {
    const counts = new Map<string, number>();
    filteredVisits.forEach((v) => {
      const key = v.diagnosis.trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const total = filteredVisits.length || 1;
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [filteredVisits]);

  const pregnancyByDayData = useMemo(() => {
    const pregVisits = filteredVisits.filter(
      (v) => v.visitType === 'متابعة حمل' || v.isPregnancyFollowUp
    );
    const totalPreg = pregVisits.length || 1;

    return ARABIC_DAYS.map(({ dayIndex, label, labelEn }) => {
      const dayPregCount = pregVisits.filter((v) => {
        const d = new Date(`${v.date}T12:00:00`);
        return d.getDay() === dayIndex;
      }).length;
      const dayAllCount = filteredVisits.filter((v) => {
        const d = new Date(`${v.date}T12:00:00`);
        return d.getDay() === dayIndex;
      }).length;

      return {
        day: isAr ? label : labelEn,
        pregnancyCount: dayPregCount,
        otherCount: Math.max(0, dayAllCount - dayPregCount),
        percentageOfPreg: Math.round((dayPregCount / totalPreg) * 100),
      };
    });
  }, [filteredVisits, isAr]);

  const peakDays = useMemo(() => {
    return [...pregnancyByDayData]
      .sort((a, b) => b.pregnancyCount - a.pregnancyCount)
      .slice(0, 2);
  }, [pregnancyByDayData]);

  const totalPregnancyVisits = filteredVisits.filter(
    (v) => v.visitType === 'متابعة حمل' || v.isPregnancyFollowUp
  ).length;
  const pregnancyShare =
    filteredVisits.length > 0
      ? Math.round((totalPregnancyVisits / filteredVisits.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr
              ? 'تحليل البيانات وحصر التشخيصات ومتابعات الحمل'
              : 'Diagnosis & Pregnancy Follow-up Analytics'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr
              ? 'مؤشرات تساعد الطبيب على تحديد الأيام الأنسب لتخصيصها لمتابعات الحمل ومعرفة التشخيصات الأكثر شيوعاً'
              : 'Breakdown of top OB/GYN diagnoses and pregnancy follow-up volume across weekdays'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-100 p-1 self-start dark:border-stone-800 dark:bg-stone-900">
          {(
            [
              ['all', isAr ? 'العيادتين معاً' : 'Both Clinics'],
              ['clinic_1', isAr ? 'عيادة المعادي' : 'Maadi Clinic'],
              ['clinic_2', isAr ? 'عيادة التجمع' : 'Tagamoa Clinic'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setClinicFilter(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                clinicFilter === id
                  ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-800 dark:text-[#DFB6AE]'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {isAr ? 'إجمالي الزيارات المحللة' : 'Total Analyzed Visits'}
          </span>
          <p className="mt-1 text-2xl font-bold text-stone-900 tabular-nums dark:text-stone-100">
            {filteredVisits.length}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {isAr ? `نسبة متابعة الحمل: ${pregnancyShare}%` : `Pregnancy Share: ${pregnancyShare}%`}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6E4E4E] dark:text-[#DFB6AE]">
            <CalendarCheck2 className="h-4 w-4" />
            <span>{isAr ? 'أعلى أيام متابعة الحمل' : 'Peak Pregnancy Days'}</span>
          </div>
          <p className="mt-1 text-xl font-bold text-stone-900 dark:text-stone-100">
            {peakDays.map((d) => d.day).join(isAr ? ' و ' : ' & ')}
          </p>
          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-stone-400">
            {peakDays.reduce((acc, cur) => acc + cur.percentageOfPreg, 0)}%{' '}
            {isAr ? 'من إجمالي متابعات الحمل' : 'of pregnancy visits'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
            <TrendingUp className="h-4 w-4 text-[#B47971]" />
            <span>{isAr ? 'التشخيص الأكثر تكراراً' : 'Top Diagnosis'}</span>
          </div>
          <p className="mt-1 truncate text-lg font-bold text-stone-900 dark:text-stone-100">
            {diagnosesData[0]?.name || '-'}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {diagnosesData[0]?.count ?? 0} ({diagnosesData[0]?.percent ?? 0}%)
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="border-b border-stone-100 pb-3 dark:border-stone-800">
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {isAr
                ? 'نسبة وعدد متابعات الحمل حسب أيام الأسبوع'
                : 'Pregnancy Follow-ups by Weekday'}
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {isAr
                ? 'مقارنة زيارات متابعة الحمل بباقي الكشوفات لتحديد أيام مخصصة للحوامل'
                : 'Compare pregnancy visits vs general GYN visits by day'}
            </p>
          </div>

          <div className="mt-4 h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pregnancyByDayData}
                margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#d6d3d1" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78716c', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#78716c', fontSize: 12 }} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #d6d3d1',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="pregnancyCount"
                  name={isAr ? 'متابعة حمل' : 'Pregnancy Follow-up'}
                  stackId="a"
                  fill="#6E4E4E"
                />
                <Bar
                  dataKey="otherCount"
                  name={isAr ? 'زيارات نساء أخرى' : 'Other GYN Visits'}
                  stackId="a"
                  fill="#D6C6C2"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-stone-100 pt-4 sm:grid-cols-6 dark:border-stone-800">
            {pregnancyByDayData.map((row) => (
              <div
                key={row.day}
                className="rounded-lg border border-stone-100 bg-stone-50 p-2 text-center dark:border-stone-800 dark:bg-stone-800/70"
              >
                <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                  {row.day}
                </span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                  {row.percentageOfPreg}%
                </span>
                <span className="block text-[10px] text-stone-500 tabular-nums dark:text-stone-400">
                  ({row.pregnancyCount})
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="border-b border-stone-100 pb-3 dark:border-stone-800">
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'حصر التشخيصات الأكثر شيوعاً' : 'Top Diagnoses Breakdown'}
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {isAr ? 'توزيع الحالات المسجلة حسب التشخيص' : 'Distribution of recorded diagnoses'}
            </p>
          </div>

          <div className="mt-4 h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={diagnosesData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#d6d3d1" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#78716c', fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={145}
                  tick={{ fill: '#78716c', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #d6d3d1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {diagnosesData.map((entry, idx) => (
                    <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 divide-y divide-stone-100 border-t border-stone-100 pt-2 dark:divide-stone-800 dark:border-stone-800">
            {diagnosesData.slice(0, 5).map((item) => (
              <div key={item.name} className="flex items-center justify-between py-2 text-xs">
                <span className="font-semibold text-stone-800 dark:text-stone-200">{item.name}</span>
                <span className="font-mono text-stone-600 tabular-nums dark:text-stone-400">
                  {item.count} · {item.percent}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
