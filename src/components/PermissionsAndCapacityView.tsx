import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Unlock,
  Users,
} from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import { Language, ROLE_LABELS } from '../i18n/translations';
import { AuthenticatedStaff, authService } from '../services/authService';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicCapacityMap,
  ClinicId,
  PermissionsMatrix,
  RolePermissions,
  StaffRole,
} from '../types/clinic';

interface PermissionsAndCapacityViewProps {
  lang: Language;
  currentRole: StaffRole;
  permissionsMatrix: PermissionsMatrix;
  capacityConfig: ClinicCapacityMap;
  onDataChanged: () => void;
}

const STAFF_ROLES: StaffRole[] = ['admin', 'doctor', 'reception_1', 'reception_2'];

const PERMISSION_KEYS: Array<{
  key: Exclude<keyof RolePermissions, 'allowedClinics'>;
  ar: string;
  en: string;
}> = [
  { key: 'canManageQueue', ar: 'إدارة الدور والاستقبال', en: 'Manage Queue' },
  { key: 'canSetDailyCapacity', ar: 'تحديد الحد الأقصى وقفل الحجز', en: 'Set Daily Cap & Lock' },
  { key: 'canUploadArchive', ar: 'رفع ملفات الـ PDF والأرشيف', en: 'Upload PDF Archive' },
  { key: 'canViewMedicalHistory', ar: 'عرض التاريخ المرضي والتشخيصات', en: 'View Medical History' },
  { key: 'canEditMedicalHistory', ar: 'تدوين الكشوفات والتشخيصات', en: 'Edit Medical History' },
  { key: 'canBuildPrescriptions', ar: 'كتابة وحفظ الروشتة الإلكترونية', en: 'Build Prescriptions' },
  { key: 'canViewAttendance', ar: 'عرض وتصدير شيت الحضور', en: 'Attendance & CSV' },
  { key: 'canViewAnalytics', ar: 'عرض التحليلات والإحصائيات', en: 'View Analytics' },
  { key: 'canManagePermissions', ar: 'تعديل الصلاحيات', en: 'Manage Permissions' },
];

export function PermissionsAndCapacityView({
  lang,
  currentRole,
  permissionsMatrix,
  capacityConfig,
  onDataChanged,
}: PermissionsAndCapacityViewProps) {
  const isAr = lang === 'ar';
  const [targetDate, setTargetDate] = useState(TODAY_ISO);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Staff Password Management (Admin & Doctor only)
  const canManagePasswords = currentRole === 'admin' || currentRole === 'doctor';
  const [staffAccounts, setStaffAccounts] = useState<AuthenticatedStaff[]>([]);
  const [pwTargetUsername, setPwTargetUsername] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!canManagePasswords) return;
    let active = true;
    authService
      .listStaffAccounts()
      .then((list) => {
        if (!active) return;
        setStaffAccounts(list);
        setPwTargetUsername((prev) => prev || list[0]?.username || '');
      })
      .catch(() => {
        // Ignore silently if session expired
      });
    return () => {
      active = false;
    };
  }, [canManagePasswords]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!pwTargetUsername) {
      setPwError(isAr ? 'يرجى اختيار الحساب المطلوب.' : 'Please select an account.');
      return;
    }
    if (pwNew.length < 6) {
      setPwError(
        isAr
          ? 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف أو أرقام.'
          : 'New password must be at least 6 characters.'
      );
      return;
    }
    if (pwNew !== pwConfirm) {
      setPwError(
        isAr ? 'كلمة المرور وتأكيدها غير متطابقين.' : 'Password confirmation does not match.'
      );
      return;
    }

    setPwBusy(true);
    try {
      await authService.changeStaffPassword(pwTargetUsername, pwNew);
      setPwNew('');
      setPwConfirm('');
      setPwSuccess(
        isAr
          ? `تم تحديث كلمة مرور الحساب (${pwTargetUsername}) بنجاح.`
          : `Password updated successfully for ${pwTargetUsername}.`
      );
      setTimeout(() => setPwSuccess(null), 4000);
    } catch (err) {
      setPwError(
        err instanceof Error
          ? err.message
          : isAr
          ? 'تعذر تغيير كلمة المرور.'
          : 'Failed to change password.'
      );
    } finally {
      setPwBusy(false);
    }
  };

  const handleTogglePermission = (
    roleId: StaffRole,
    key: Exclude<keyof RolePermissions, 'allowedClinics'>
  ) => {
    if (roleId === 'admin' && key === 'canManagePermissions') return;
    const current = permissionsMatrix[roleId][key];
    clinicService.updateRolePermissions(roleId, { [key]: !current });
    onDataChanged();
    showToast(isAr ? 'تم تحديث الصلاحية بنجاح.' : 'Permission updated.');
  };

  const handleToggleClinicAccess = (roleId: StaffRole, clinicId: ClinicId) => {
    const current = permissionsMatrix[roleId].allowedClinics;
    const exists = current.includes(clinicId);
    if (exists && current.length === 1) {
      showToast(
        isAr
          ? 'يجب أن يمتلك الحساب صلاحية عيادة واحدة على الأقل.'
          : 'Account must retain at least one clinic.'
      );
      return;
    }
    const next = exists ? current.filter((c) => c !== clinicId) : [...current, clinicId];
    clinicService.updateRolePermissions(roleId, { allowedClinics: next });
    onDataChanged();
    showToast(isAr ? 'تم تحديث صلاحية الفروع.' : 'Clinic access updated.');
  };

  const handleDefaultLimitChange = (clinicId: ClinicId, limit: number) => {
    if (Number.isNaN(limit) || limit < 1) return;
    clinicService.setClinicDefaultLimit(clinicId, limit);
    onDataChanged();
  };

  const handleDateLimitChange = (clinicId: ClinicId, limit: number, manualClosed?: boolean) => {
    if (Number.isNaN(limit) || limit < 1) return;
    clinicService.setClinicDateCapacity(clinicId, targetDate, limit, manualClosed);
    onDataChanged();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
          {isAr
            ? 'إدارة الصلاحيات والحد الأقصى للحالات اليومية'
            : 'Role Permissions & Daily Clinic Capacity'}
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          {isAr
            ? 'تحديد صلاحيات الأدمن والدكتور والاستقبال لكل فرع، وضبط الحد الأقصى لعدد الحالات اليومية وإغلاق الحجز التلقائي'
            : 'Configure Admin, Doctor & Reception permissions per clinic and enforce daily booking caps'}
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          <Check className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Section 1: Daily Clinic Capacity & Booking Lock */}
      <section className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-center dark:border-stone-800">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
              <Users className="h-5 w-5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
              <span>
                {isAr
                  ? 'الحد الأقصى لعدد الحالات اليومية وقفل الحجز'
                  : 'Daily Patient Capacity & Booking Lock'}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {isAr
                ? 'عند اكتمال العدد المحدد أو تفعيل الإغلاق اليدوي، يتم قفل الحجز تلقائياً في واجهة المريض'
                : 'Patient self-booking automatically closes once the limit is reached or manual lock is enabled'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-stone-400" />
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              {isAr ? 'تاريخ التحكم:' : 'Target Date:'}
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {(['clinic_1', 'clinic_2'] as ClinicId[]).map((clinicId) => {
            const capStatus = clinicService.getClinicDayCapacityStatus(clinicId, targetDate);
            const defaultLimit = capacityConfig[clinicId].defaultDailyLimit;

            return (
              <div
                key={clinicId}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-5 space-y-4 dark:border-stone-700 dark:bg-stone-800/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {CLINICS[clinicId].name}
                    </h4>
                    <p className="mt-0.5 text-xs text-stone-500 tabular-nums dark:text-stone-400">
                      {isAr
                        ? `محجوز بتاريخ ${targetDate}: ${capStatus.bookedCount} من ${capStatus.limit} حالة`
                        : `Booked on ${targetDate}: ${capStatus.bookedCount} / ${capStatus.limit}`}
                    </p>
                  </div>

                  <span
                    className={`rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                      capStatus.isClosed
                        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {capStatus.isClosed
                      ? isAr
                        ? 'الحجز مغلق'
                        : 'Closed'
                      : isAr
                      ? `متاح (${capStatus.remaining})`
                      : `Open (${capStatus.remaining})`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {isAr ? `الحد الأقصى لتاريخ ${targetDate}` : `Limit for ${targetDate}`}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={capStatus.limit}
                      onChange={(e) =>
                        handleDateLimitChange(
                          clinicId,
                          Number(e.target.value),
                          capStatus.manualClosed
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {isAr ? 'الحد الأقصى الافتراضي يومياً' : 'Default Daily Limit'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={defaultLimit}
                      onChange={(e) =>
                        handleDefaultLimitChange(clinicId, Number(e.target.value))
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-stone-200 pt-3 dark:border-stone-700">
                  <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'قفل الحجز يدوياً لهذا اليوم' : 'Manual Booking Lock'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleDateLimitChange(clinicId, capStatus.limit, !capStatus.manualClosed)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      capStatus.manualClosed
                        ? 'bg-rose-700 text-white hover:bg-rose-800'
                        : 'border border-stone-200 bg-white text-stone-800 hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100'
                    }`}
                  >
                    {capStatus.manualClosed ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>{isAr ? 'مغلق (اضغط لفتح الحجز)' : 'Locked (Click to Unlock)'}</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>{isAr ? 'مفتوح (اضغط للقفل)' : 'Open (Click to Lock)'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Role Permissions Matrix per Clinic */}
      <section className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
        <div className="border-b border-stone-100 pb-4 dark:border-stone-800">
          <h3 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
            <ShieldCheck className="h-5 w-5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
            <span>
              {isAr
                ? 'صلاحيات الأدمن والدكتور والاستقبال لكل عيادة'
                : 'Permissions Matrix (Admin, Doctor, Reception per Clinic)'}
            </span>
          </h3>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {isAr
              ? 'أي تعديل هنا يُطبّق فوراً على القوائم والوصول للبيانات عند التبديل بين الحسابات'
              : 'Changes apply immediately across navigation and modules when switching roles'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {STAFF_ROLES.map((roleId) => {
            const rolePerm = permissionsMatrix[roleId];
            return (
              <div
                key={roleId}
                className="rounded-xl border border-stone-200 bg-stone-50/50 p-5 space-y-4 dark:border-stone-700 dark:bg-stone-800/50"
              >
                <div className="border-b border-stone-200 pb-3 dark:border-stone-700">
                  <h4 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    {ROLE_LABELS[lang][roleId].label}
                  </h4>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {ROLE_LABELS[lang][roleId].subtitle}
                  </p>
                </div>

                {/* Allowed Clinics */}
                <div>
                  <span className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                    {isAr ? 'الفروع المسموح بإدارتها:' : 'Allowed Clinics:'}
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(['clinic_1', 'clinic_2'] as ClinicId[]).map((cId) => {
                      const active = rolePerm.allowedClinics.includes(cId);
                      return (
                        <button
                          key={cId}
                          type="button"
                          onClick={() => handleToggleClinicAccess(roleId, cId)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                              : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-400'
                          }`}
                        >
                          {CLINICS[cId].shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Granular Capabilities */}
                <div className="divide-y divide-stone-200/70 rounded-lg border border-stone-200 bg-white dark:divide-stone-700 dark:border-stone-700 dark:bg-stone-900">
                  {PERMISSION_KEYS.map(({ key, ar, en }) => {
                    const checked = rolePerm[key];
                    const disabled = roleId === 'admin' && key === 'canManagePermissions';
                    return (
                      <label
                        key={key}
                        className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${
                          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800/60'
                        }`}
                      >
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {isAr ? ar : en}
                        </span>
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={checked}
                          onChange={() => handleTogglePermission(roleId, key)}
                          className="h-4 w-4 rounded text-[#6E4E4E]"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Change Staff Account Passwords (Admin & Doctor) */}
      {canManagePasswords && (
        <section className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="border-b border-stone-100 pb-4 dark:border-stone-800">
            <h3 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
              <KeyRound className="h-5 w-5 text-[#8A5E5A] dark:text-[#DFB6AE]" />
              <span>
                {isAr ? 'تغيير كلمات مرور الموظفين والحسابات' : 'Change Staff Passwords'}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {isAr
                ? currentRole === 'admin'
                  ? 'يمكن للأدمن تعديل كلمة مرور أي حساب (الإدارة، الدكتور، تمريض الفرعين)'
                  : 'يمكن للدكتور تعديل كلمة مرور حساب الدكتور وحسابات تمريض الفرعين'
                : 'Update staff login credentials securely on the server.'}
            </p>
          </div>

          {pwError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}

          {pwSuccess && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              <Check className="h-4 w-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
            <div>
              <label
                htmlFor="pw-account-select"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {isAr ? 'الحساب' : 'Account'}
              </label>
              <select
                id="pw-account-select"
                value={pwTargetUsername}
                onChange={(e) => setPwTargetUsername(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              >
                {staffAccounts.map((acc) => (
                  <option key={acc.username} value={acc.username}>
                    {acc.username} — {isAr ? acc.displayNameAr : acc.displayNameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pw-new-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="pw-new-input"
                  type={pwShow ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={pwNew}
                  onChange={(e) => setPwNew(e.target.value)}
                  dir="ltr"
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
                <button
                  type="button"
                  onClick={() => setPwShow((v) => !v)}
                  aria-label={pwShow ? 'إخفاء' : 'إظهار'}
                  className={`absolute top-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 ${
                    isAr ? 'left-2.5' : 'right-2.5'
                  }`}
                >
                  {pwShow ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="pw-confirm-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
              </label>
              <input
                id="pw-confirm-input"
                type={pwShow ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={pwConfirm}
                onChange={(e) => setPwConfirm(e.target.value)}
                dir="ltr"
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={pwBusy}
                className="w-full rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#5A3E3E] disabled:opacity-60"
              >
                {pwBusy
                  ? isAr
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isAr
                  ? 'حفظ كلمة المرور الجديدة'
                  : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
