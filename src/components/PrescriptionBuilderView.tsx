import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  FileCheck2,
  FlaskConical,
  Phone,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  OBGYN_LAB_TESTS_LIBRARY,
  OBGYN_MEDICATION_LIBRARY,
  TODAY_ISO,
} from '../data/mockData';
import { Language } from '../i18n/translations';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  DOCTOR_PROFILE,
  LabTestOrder,
  LabTestTemplate,
  MedicationTemplate,
  Patient,
  Prescription,
  PrescriptionItem,
} from '../types/clinic';
import { MotherBabyWatermarkSvg } from './ClinicLogoMark';
import {
  downloadPrescriptionA5Html,
  printPrescriptionA5,
} from '../utils/printHelper';

interface PrescriptionBuilderViewProps {
  lang: Language;
  patients: Patient[];
  prescriptions: Prescription[];
  initialPatientId: string | null;
  initialPrescriptionId?: string | null;
  onDataChanged: () => void;
  onOpenPatientProfile?: (patientId: string) => void;
}

export function PrescriptionBuilderView({
  lang,
  patients,
  prescriptions,
  initialPatientId,
  initialPrescriptionId,
  onDataChanged,
  onOpenPatientProfile,
}: PrescriptionBuilderViewProps) {
  const isAr = lang === 'ar';
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || ''
  );

  const [clinicId, setClinicId] = useState<ClinicId>('clinic_1');
  const [rxDate, setRxDate] = useState(TODAY_ISO);
  const [diagnosis, setDiagnosis] = useState('متابعة حمل');
  const [instructions, setInstructions] = useState(
    'الالتزام بالجرعات المحددة ومراجعة العيادة في الموعد المحدد.'
  );
  const [followUpDate, setFollowUpDate] = useState('');
  const [items, setItems] = useState<PrescriptionItem[]>([
    {
      id: 'item-init-1',
      medicationName: 'Feroglobin B12 Caps',
      dosage: 'كبسولة واحدة',
      frequency: 'مرة يومياً بعد الغداء',
      duration: 'شهر',
      notes: 'يؤخذ بعيداً عن الكالسيوم ومنتجات الألبان بساعتين',
    },
  ]);
  const [labTests, setLabTests] = useState<LabTestOrder[]>([]);

  // Switch between Medications & Lab Tests picker
  const [pickerTab, setPickerTab] = useState<'meds' | 'labs'>('meds');

  // Manual Medication fields
  const [manualName, setManualName] = useState('');
  const [manualDosage, setManualDosage] = useState('قرص واحد');
  const [manualFreq, setManualFreq] = useState('مرة واحدة يومياً');
  const [manualDuration, setManualDuration] = useState('شهر');
  const [manualNotes, setManualNotes] = useState('');
  const [medCategory, setMedCategory] = useState<string>('الكل');

  // Manual Lab Test fields
  const [labCategory, setLabCategory] = useState<string>('الكل');
  const [manualLabName, setManualLabName] = useState('');
  const [manualLabNotes, setManualLabNotes] = useState('');

  const [savedNotice, setSavedNotice] = useState<{ message: string; isError?: boolean } | null>(
    null
  );
  const [loadedRxId, setLoadedRxId] = useState<string | null>(null);

  const loadPrescriptionIntoEditor = (rx: Prescription) => {
    setSelectedPatientId(rx.patientId);
    setClinicId(rx.clinicId);
    setRxDate(rx.date);
    setDiagnosis(rx.diagnosis);
    setItems(rx.items.map((i) => ({ ...i })));
    setLabTests((rx.labTests || []).map((l) => ({ ...l })));
    setInstructions(rx.instructions);
    setFollowUpDate(rx.followUpDate || '');
    setLoadedRxId(rx.id);
  };

  useEffect(() => {
    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
      setLoadedRxId(null);
    }
  }, [initialPatientId]);

  useEffect(() => {
    if (initialPrescriptionId) {
      const found = prescriptions.find((rx) => rx.id === initialPrescriptionId);
      if (found) {
        loadPrescriptionIntoEditor(found);
      }
    }
  }, [initialPrescriptionId, prescriptions]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || patients[0],
    [patients, selectedPatientId]
  );

  const patientSavedPrescriptions = useMemo(() => {
    if (!selectedPatient) return [];
    return prescriptions.filter((rx) => rx.patientId === selectedPatient.id);
  }, [prescriptions, selectedPatient]);

  const medCategories = useMemo(
    () => ['الكل', ...Array.from(new Set(OBGYN_MEDICATION_LIBRARY.map((m) => m.category)))],
    []
  );

  const labCategories = useMemo(
    () => ['الكل', ...Array.from(new Set(OBGYN_LAB_TESTS_LIBRARY.map((l) => l.category)))],
    []
  );

  const filteredMedTemplates = useMemo(() => {
    if (medCategory === 'الكل') return OBGYN_MEDICATION_LIBRARY;
    return OBGYN_MEDICATION_LIBRARY.filter((m) => m.category === medCategory);
  }, [medCategory]);

  const filteredLabTemplates = useMemo(() => {
    if (labCategory === 'الكل') return OBGYN_LAB_TESTS_LIBRARY;
    return OBGYN_LAB_TESTS_LIBRARY.filter((l) => l.category === labCategory);
  }, [labCategory]);

  const handleQuickAddMed = (tpl: MedicationTemplate) => {
    setItems((prev) => [
      ...prev,
      {
        id: `rxi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        medicationName: tpl.name,
        dosage: tpl.defaultDosage,
        frequency: tpl.defaultFrequency,
        duration: tpl.defaultDuration,
        notes: tpl.defaultNotes,
      },
    ]);
  };

  const handleAddManualMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: `rxi-${Date.now()}`,
        medicationName: manualName.trim(),
        dosage: manualDosage.trim() || 'حسب الإرشادات',
        frequency: manualFreq.trim() || 'يومياً',
        duration: manualDuration.trim() || 'أسبوعين',
        notes: manualNotes.trim() || undefined,
      },
    ]);
    setManualName('');
    setManualNotes('');
  };

  const handleQuickAddLab = (tpl: LabTestTemplate) => {
    setLabTests((prev) => [
      ...prev,
      {
        id: `lab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        testName: tpl.name,
        notes: tpl.defaultNotes,
      },
    ]);
  };

  const handleAddManualLab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLabName.trim()) return;
    setLabTests((prev) => [
      ...prev,
      {
        id: `lab-${Date.now()}`,
        testName: manualLabName.trim(),
        notes: manualLabNotes.trim() || undefined,
      },
    ]);
    setManualLabName('');
    setManualLabNotes('');
  };

  const handleRemoveMed = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleRemoveLab = (id: string) => {
    setLabTests((prev) => prev.filter((lab) => lab.id !== id));
  };

  const handleNewBlankRx = () => {
    setItems([]);
    setLabTests([]);
    setLoadedRxId(null);
    setRxDate(TODAY_ISO);
  };

  const rxContentCount = items.length + labTests.length;
  const previewScale =
    rxContentCount === 0
      ? 1
      : rxContentCount <= 2
      ? 1.05
      : rxContentCount <= 4
      ? 1
      : rxContentCount <= 6
      ? 0.94
      : rxContentCount <= 9
      ? 0.87
      : 0.78;

  const showNotice = (message: string, isError = false, ms = 4200) => {
    setSavedNotice({ message, isError });
    setTimeout(() => setSavedNotice(null), ms);
  };

  const handleSavePrescription = () => {
    if (!selectedPatient) {
      showNotice(
        isAr
          ? 'يرجى فتح ملف مريضة أو اختيار مريضة أولاً قبل حفظ الروشتة.'
          : 'Please select or create a patient file before saving the prescription.',
        true
      );
      return;
    }
    if (items.length === 0 && labTests.length === 0) {
      showNotice(
        isAr
          ? 'يرجى إضافة دواء واحد أو تحليل واحد على الأقل قبل الحفظ.'
          : 'Please add at least one medication or lab test.',
        true
      );
      return;
    }

    try {
      const saved = clinicService.savePrescription(
        {
          patientId: selectedPatient.id,
          patientName: selectedPatient.fullName,
          patientAge: selectedPatient.age,
          patientFileNumber: selectedPatient.fileNumber,
          clinicId,
          date: rxDate,
          diagnosis,
          items,
          labTests,
          instructions,
          followUpDate: followUpDate || undefined,
        },
        { syncToTimeline: true, existingId: loadedRxId || undefined }
      );
      setLoadedRxId(saved.id);
      onDataChanged();
      showNotice(
        isAr
          ? loadedRxId
            ? `تم تحديث الروشتة (${saved.id}) في ملف ${selectedPatient.fullName} بنجاح.`
            : `تم حفظ الروشتة (${saved.id}) وتحديث الملف الطبي وسجل الزيارات لـ ${selectedPatient.fullName}.`
          : `Prescription saved & synced to ${selectedPatient.fullName}'s medical timeline.`
      );
    } catch (err) {
      showNotice(
        err instanceof Error
          ? err.message
          : isAr
          ? 'تعذر حفظ الروشتة. يرجى المحاولة مرة أخرى.'
          : 'Failed to save prescription.',
        true,
        5500
      );
    }
  };

  const buildPrintablePayload = () => ({
    patientName: selectedPatient?.fullName || '—',
    patientAge: selectedPatient?.age,
    patientFileNumber: selectedPatient?.fileNumber,
    patientAllergies: selectedPatient?.allergies,
    clinicId,
    date: rxDate,
    diagnosis,
    items,
    labTests,
    instructions,
    followUpDate: followUpDate || undefined,
  });

  const handlePrintPrescription = () => {
    // Auto-save/update into the patient file whenever printing so nothing is ever lost
    if (selectedPatient && (items.length > 0 || labTests.length > 0)) {
      try {
        const saved = clinicService.savePrescription(
          {
            patientId: selectedPatient.id,
            patientName: selectedPatient.fullName,
            patientAge: selectedPatient.age,
            patientFileNumber: selectedPatient.fileNumber,
            clinicId,
            date: rxDate,
            diagnosis,
            items,
            labTests,
            instructions,
            followUpDate: followUpDate || undefined,
          },
          { syncToTimeline: true, existingId: loadedRxId || undefined }
        );
        setLoadedRxId(saved.id);
        onDataChanged();
        showNotice(
          isAr
            ? `تم حفظ الروشتة (${saved.id}) في ملف ${selectedPatient.fullName} وفتح نافذة الطباعة (A5).`
            : `Prescription saved & print dialog opened (A5).`,
          false,
          8000
        );
      } catch (err) {
        showNotice(
          err instanceof Error
            ? err.message
            : isAr
            ? 'تعذر حفظ الروشتة قبل الطباعة.'
            : 'Failed to save prescription before printing.',
          true,
          6000
        );
      }
    } else if (!selectedPatient) {
      showNotice(
        isAr
          ? 'تم فتح الطباعة (لم يتم اختيار ملف مريضة للحفظ).'
          : 'Opening print (no patient selected for saving).',
        false,
        6000
      );
    }

    printPrescriptionA5(buildPrintablePayload());
  };

  const handleDownloadPrintableRx = () => {
    if (selectedPatient && (items.length > 0 || labTests.length > 0)) {
      try {
        const saved = clinicService.savePrescription(
          {
            patientId: selectedPatient.id,
            patientName: selectedPatient.fullName,
            patientAge: selectedPatient.age,
            patientFileNumber: selectedPatient.fileNumber,
            clinicId,
            date: rxDate,
            diagnosis,
            items,
            labTests,
            instructions,
            followUpDate: followUpDate || undefined,
          },
          { syncToTimeline: true, existingId: loadedRxId || undefined }
        );
        setLoadedRxId(saved.id);
        onDataChanged();
      } catch {
        // Proceed with downloading printable sheet even if storage is full
      }
    }
    downloadPrescriptionA5Html(buildPrintablePayload());
  };

  return (
    <div className="space-y-6">
      {/* Page Action Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center no-print">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr
              ? 'الروشتة الإلكترونية والتحاليل (مقاس A5)'
              : 'Digital Prescription & Lab Orders (A5)'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr
              ? 'أضيفي الأدوية والتحاليل والأشعة واحفظيها مباشرة في ملف المريضة وتاريخها المرضي'
              : 'Add medications & lab/ultrasound orders and save directly to the patient profile'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewBlankRx}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isAr ? 'روشتة فارغة' : 'Blank Rx'}</span>
          </button>
          <button
            type="button"
            onClick={handleSavePrescription}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#6E4E4E] bg-[#FAF1EF] px-4 py-2.5 text-xs font-bold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:border-[#B47971] dark:bg-[#3A2828] dark:text-[#E5C4BE] whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>{isAr ? 'حفظ الروشتة في ملف المريضة' : 'Save to Patient File'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPrescription}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>{isAr ? 'طباعة الروشتة' : 'Print Prescription'}</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold no-print ${
            savedNotice.isError
              ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{savedNotice.message}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!savedNotice.isError && (
              <button
                type="button"
                onClick={handleDownloadPrintableRx}
                className="text-xs font-bold underline hover:opacity-80"
              >
                {isAr ? 'تنزيل نسخة A5 للطباعة' : 'Download A5 Copy'}
              </button>
            )}
            {!savedNotice.isError && selectedPatient && onOpenPatientProfile && (
              <button
                type="button"
                onClick={() => onOpenPatientProfile(selectedPatient.id)}
                className="text-xs font-bold underline hover:opacity-80"
              >
                {isAr ? 'عرض في ملف المريضة' : 'Open Patient Profile'}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Builder Controls */}
        <section className="space-y-5 xl:col-span-5 no-print">
          {/* Patient & Visit Meta */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-4 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {isAr ? 'بيانات المريضة والزيارة' : 'Patient & Visit Details'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'المريضة' : 'Patient'}
                </label>
                <select
                  value={selectedPatient?.id || ''}
                  onChange={(e) => {
                    setSelectedPatientId(e.target.value);
                    setLoadedRxId(null);
                  }}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                >
                  {patients.length === 0 ? (
                    <option value="">
                      {isAr ? 'لا توجد ملفات مرضى بعد' : 'No patient records yet'}
                    </option>
                  ) : (
                    patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.fileNumber})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'العيادة' : 'Clinic Branch'}
                </label>
                <select
                  value={clinicId}
                  onChange={(e) => setClinicId(e.target.value as ClinicId)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                >
                  <option value="clinic_1">{CLINICS.clinic_1.shortName}</option>
                  <option value="clinic_2">{CLINICS.clinic_2.shortName}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'التشخيص' : 'Diagnosis'}
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  {isAr ? 'تاريخ الروشتة' : 'Date'}
                </label>
                <input
                  type="date"
                  value={rxDate}
                  onChange={(e) => setRxDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                {isAr ? 'تعليمات عامة وموعد الاستشارة' : 'Instructions & Follow-up Date'}
              </label>
              <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>
            </div>
          </div>

          {/* Toggle between Medications vs Lab Tests/Scans */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
              <button
                type="button"
                onClick={() => setPickerTab('meds')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-bold transition-colors ${
                  pickerTab === 'meds'
                    ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-700 dark:text-[#DFB6AE]'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                }`}
              >
                <Pill className="h-3.5 w-3.5" />
                <span>{isAr ? `الأدوية (${items.length})` : `Medications (${items.length})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('labs')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-bold transition-colors ${
                  pickerTab === 'labs'
                    ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-700 dark:text-[#DFB6AE]'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                <span>
                  {isAr ? `التحاليل والأشعة (${labTests.length})` : `Labs & Scans (${labTests.length})`}
                </span>
              </button>
            </div>

            {pickerTab === 'meds' ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {medCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMedCategory(cat)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        medCategory === cat
                          ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="max-h-48 divide-y divide-stone-100 overflow-y-auto rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-700">
                  {filteredMedTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleQuickAddMed(tpl)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-right hover:bg-[#FAF3F1] dark:hover:bg-stone-800 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100" dir="ltr">
                          {tpl.name}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {tpl.defaultDosage} · {tpl.defaultFrequency} · {tpl.defaultDuration}
                        </p>
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-[#8A5E5A] dark:text-[#D5A79F]" />
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddManualMed} className="space-y-2.5 border-t border-stone-100 pt-3 dark:border-stone-800">
                  <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    {isAr ? 'أو إضافة دواء يدوياً:' : 'Or add custom medication:'}
                  </p>
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder={isAr ? 'اسم الدواء والتركيز...' : 'Medication name & strength...'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={manualDosage}
                      onChange={(e) => setManualDosage(e.target.value)}
                      placeholder={isAr ? 'الجرعة' : 'Dosage'}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={manualFreq}
                      onChange={(e) => setManualFreq(e.target.value)}
                      placeholder={isAr ? 'التكرار' : 'Frequency'}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={manualDuration}
                      onChange={(e) => setManualDuration(e.target.value)}
                      placeholder={isAr ? 'المدة' : 'Duration'}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>
                  <input
                    type="text"
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    placeholder={isAr ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#23272A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-[#7B5656] dark:hover:bg-[#6E4E4E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إدراج الدواء' : 'Add Medication'}</span>
                  </button>
                </form>
              </div>
            ) : (
              /* LAB TESTS & SCANS PICKER */
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {labCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLabCategory(cat)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        labCategory === cat
                          ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="max-h-48 divide-y divide-stone-100 overflow-y-auto rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-700">
                  {filteredLabTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleQuickAddLab(tpl)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-right hover:bg-[#FAF3F1] dark:hover:bg-stone-800 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                          {tpl.name}
                        </p>
                        {tpl.defaultNotes && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            {tpl.defaultNotes}
                          </p>
                        )}
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-[#8A5E5A] dark:text-[#D5A79F]" />
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddManualLab} className="space-y-2.5 border-t border-stone-100 pt-3 dark:border-stone-800">
                  <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    {isAr ? 'أو إضافة تحليل / أشعة يدوياً:' : 'Or add custom lab / scan:'}
                  </p>
                  <input
                    type="text"
                    required
                    value={manualLabName}
                    onChange={(e) => setManualLabName(e.target.value)}
                    placeholder={isAr ? 'اسم التحليل أو الأشعة المطلوبة...' : 'Lab test or scan name...'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <input
                    type="text"
                    value={manualLabNotes}
                    onChange={(e) => setManualLabNotes(e.target.value)}
                    placeholder={isAr ? 'شروط التحليل (مثال: صيام 8 ساعات)' : 'Prep notes (optional)'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#23272A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-[#7B5656] dark:hover:bg-[#6E4E4E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إدراج التحليل في الروشتة' : 'Add Lab / Scan'}</span>
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Saved Prescriptions History for Selected Patient */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 dark:border-stone-800">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {isAr
                  ? `الروشتات المحفوظة (${patientSavedPrescriptions.length})`
                  : `Saved Prescriptions (${patientSavedPrescriptions.length})`}
              </h3>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                {selectedPatient?.fullName}
              </span>
            </div>

            {patientSavedPrescriptions.length === 0 ? (
              <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                {isAr
                  ? 'لم يتم حفظ روشتات لهذه المريضة بعد. اضغطي "حفظ الروشتة" لإضافتها لسجلها.'
                  : 'No saved prescriptions for this patient yet.'}
              </p>
            ) : (
              <div className="mt-3 max-h-48 divide-y divide-stone-100 overflow-y-auto dark:divide-stone-800">
                {patientSavedPrescriptions.map((rx) => {
                  const isLoaded = loadedRxId === rx.id;
                  return (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => loadPrescriptionIntoEditor(rx)}
                      className={`flex w-full items-center justify-between gap-2 px-2.5 py-2.5 text-right transition-colors ${
                        isLoaded
                          ? 'bg-[#FAF1EF] dark:bg-[#3A2828]'
                          : 'hover:bg-stone-50 dark:hover:bg-stone-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                          {rx.diagnosis || 'روشتة طبية'}
                        </p>
                        <p className="text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                          {rx.date} · {rx.items.length} أدوية · {(rx.labTests || []).length} تحاليل
                        </p>
                      </div>
                      <FileCheck2 className="h-4 w-4 shrink-0 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Print-Ready A5 Medical Prescription Sheet */}
        <section className="xl:col-span-7 print-only-container">
          <div
            dir="rtl"
            className="mx-auto flex min-h-[720px] w-full max-w-[620px] flex-col justify-between rounded-xl border border-[#DFD2CE] bg-white px-7 py-6 text-[#23272A] shadow-sm sm:px-8 sm:py-7 print-only-container"
          >
            {/* Split Two-Column Header (always side-by-side for A5 symmetry) */}
            <header className="grid grid-cols-2 items-start gap-5 border-b-[1.5px] border-[#B99892] pb-3.5">
              <div className="text-right">
                <p className="text-[11px] font-semibold leading-none text-[#B47971]">دكتور</p>
                <h1 className="mt-1 text-[17px] font-bold leading-snug text-[#6E4E4E] sm:text-[19px]">
                  محمد أحمد بهاء الدين
                </h1>
                <p className="mt-1.5 text-[10.5px] font-bold leading-[1.55] text-[#23272A]">
                  استشاري وأستاذ م النساء والتوليد
                  <br />
                  والعقم والمناظير والحقن المجهري
                </p>
                <p className="mt-1 text-[9.5px] leading-[1.55] text-[#4A4E52]">
                  دكتوراه النساء والتوليد - القصر العيني، جامعة القاهرة
                  <br />
                  عضو الجمعية الأوروبية لأطفال الأنابيب · زميل الكلية الملكية بإنجلترا
                </p>
              </div>

              <div dir="ltr" className="text-left">
                <p className="text-[10px] font-semibold uppercase tracking-wider leading-none text-[#B47971]">
                  Doctor
                </p>
                <h2 className="mt-1 text-[13.5px] font-bold leading-snug text-[#6E4E4E] sm:text-[15px]">
                  Dr. Mohamed Ahmed Bahaa Eldin
                </h2>
                <p className="mt-1.5 text-[10.5px] font-semibold leading-[1.55] text-[#23272A]">
                  Consultant &amp; Assistant Professor
                  <br />
                  of Obstetrics &amp; Gynecology
                </p>
                <p className="mt-1 text-[9.5px] leading-[1.55] text-[#4A4E52]">
                  M.D Cairo University - Kasr Alaini Hospital
                  <br />
                  Member of ESHRE · MRCOG
                </p>
              </div>
            </header>

            {/* Body */}
            <div className="relative flex flex-1 flex-col pt-3 pb-5">
              {/* Patient / Date / File Metadata Bar — clean single-line alignment */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-[#E8DEDC] pb-2.5 text-[11px]">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-[#7A5E5A]">الاسم:</span>
                  <span className="truncate font-bold text-[#23272A]">
                    {selectedPatient?.fullName || '—'}
                  </span>
                  {selectedPatient?.age ? (
                    <span className="shrink-0 text-[10px] text-[#6B5B59] tabular-nums">
                      ({selectedPatient.age} سنة)
                    </span>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                    <span className="font-semibold text-[#7A5E5A]">التاريخ:</span>
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] font-bold text-[#23272A] tabular-nums"
                    >
                      {rxDate}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                    <span className="font-semibold text-[#7A5E5A]">ملف:</span>
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] font-bold text-[#23272A] tabular-nums"
                    >
                      {selectedPatient?.fileNumber || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Diagnosis & Rx Symbol Row */}
              <div className="mt-2.5 flex items-baseline justify-between gap-4 border-b border-[#F4ECEA] pb-1.5">
                <p className="text-[11.5px] font-semibold text-[#6E4E4E]">
                  {diagnosis ? (
                    <>
                      <span className="text-[#8A5E5A]">التشخيص: </span>
                      <span className="text-[#23272A]">{diagnosis}</span>
                    </>
                  ) : (
                    <span className="text-[#9E8B87]">التشخيص: —</span>
                  )}
                </p>
                <span
                  dir="ltr"
                  className="shrink-0 font-serif text-[22px] font-bold italic leading-none tracking-tight text-[#8A5E5A]"
                >
                  Rx
                </span>
              </div>

              {selectedPatient && selectedPatient.allergies.length > 0 && (
                <p className="mt-2 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10.5px] font-bold text-rose-800">
                  تنبيه حساسية: {selectedPatient.allergies.join('، ')}
                </p>
              )}

              {/* Writing Area with 7% Centered Watermark */}
              <div className="relative mt-3 flex-1 min-h-[340px]">
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center text-[#7D5A5A] opacity-[0.07] select-none"
                  aria-hidden="true"
                >
                  <MotherBabyWatermarkSvg className="h-60 w-60" />
                </div>

                <div
                  className="relative z-10 space-y-4 origin-top-right transition-transform"
                  style={{
                    fontSize: `${Math.round(previewScale * 100)}%`,
                  }}
                >
                  {/* Medications List */}
                  {items.length > 0 && (
                    <ol className="divide-y divide-[#EFE8E6]">
                      {items.map((item, idx) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <span
                                dir="ltr"
                                className="w-5 shrink-0 font-mono text-[11px] font-bold text-[#B47971] tabular-nums"
                              >
                                {idx + 1}.
                              </span>
                              <p
                                className="text-[13.5px] font-bold leading-snug text-[#23272A]"
                                dir="ltr"
                              >
                                {item.medicationName}
                              </p>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 pr-7 text-[11.5px] leading-relaxed text-[#3F4449]">
                              <span className="font-semibold text-[#6E4E4E]">{item.dosage}</span>
                              <span className="text-stone-300">·</span>
                              <span>{item.frequency}</span>
                              <span className="text-stone-300">·</span>
                              <span>لمدة {item.duration}</span>
                            </div>
                            {item.notes && (
                              <p className="mt-0.5 pr-7 text-[10.5px] leading-relaxed text-[#6B5B59]">
                                {item.notes}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMed(item.id)}
                            title="حذف"
                            className="mt-0.5 shrink-0 rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 no-print"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Requested Lab Tests & Ultrasound Orders */}
                  {labTests.length > 0 && (
                    <div className="border-t border-[#DFD2CE] pt-3">
                      <div className="flex items-baseline justify-between border-b border-[#F4ECEA] pb-1">
                        <span className="text-[11.5px] font-bold text-[#6E4E4E]">
                          التحاليل والأشعة المطلوبة
                        </span>
                        <span
                          className="text-[10px] font-semibold tracking-wide text-[#8A5E5A]"
                          dir="ltr"
                        >
                          Requested Investigations
                        </span>
                      </div>
                      <ul className="mt-1.5 divide-y divide-[#EFE8E6]">
                        {labTests.map((lab, idx) => (
                          <li
                            key={lab.id}
                            className="flex items-start justify-between gap-3 py-1.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2">
                                <span
                                  dir="ltr"
                                  className="w-5 shrink-0 font-mono text-[11px] font-bold text-[#B47971] tabular-nums"
                                >
                                  {idx + 1}.
                                </span>
                                <p className="text-[12px] font-bold leading-snug text-[#23272A]">
                                  {lab.testName}
                                </p>
                              </div>
                              {lab.notes && (
                                <p className="mt-0.5 pr-7 text-[10.5px] leading-relaxed text-[#6B5B59]">
                                  {lab.notes}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveLab(lab.id)}
                              title="حذف"
                              className="shrink-0 rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 no-print"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {items.length === 0 && labTests.length === 0 && (
                    <div className="py-16 text-center text-xs text-stone-400">
                      <Pill className="mx-auto h-6 w-6 text-stone-300" />
                      <p className="mt-2">أضيفي الأدوية أو التحاليل من القائمة الجانبية</p>
                    </div>
                  )}

                  {(instructions || followUpDate) && (
                    <div className="mt-3 space-y-1 border-t border-dashed border-[#E2D6D3] pt-2.5 text-[11px] leading-relaxed text-[#4A4E52]">
                      {instructions && (
                        <p>
                          <span className="font-bold text-[#6E4E4E]">تعليمات: </span>
                          <span>{instructions}</span>
                        </p>
                      )}
                      {followUpDate && (
                        <p className="flex items-baseline gap-1.5 font-semibold text-[#6E4E4E]">
                          <span>موعد الاستشارة القادمة:</span>
                          <span dir="ltr" className="font-mono font-bold tabular-nums">
                            {followUpDate}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <footer className="border-t-[1.5px] border-[#B99892] pt-3 text-[10px] text-[#3B3F44]">
              <div className="space-y-1 leading-[1.6]">
                <p>
                  <span className="font-bold text-[#6E4E4E]">عيادة المعادي: </span>
                  ٢٩ شارع النصر، المعادي الجديدة، أمام سيراميكا كليوباترا - الدور الأرضي
                </p>
                <p>
                  <span className="font-bold text-[#6E4E4E]">عيادة التجمع: </span>
                  شارع التسعين الشمالي - عيادات &quot;كايرو ميديكال سنتر CMC&quot; الدور الثالث - عيادة ٣٠٨ القاهرة الجديدة
                </p>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-[#EFE8E6] pt-2">
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#6E4E4E]">
                    <Phone className="h-3 w-3 shrink-0 text-[#B47971]" />
                    <span dir="ltr" className="font-mono tabular-nums whitespace-nowrap">
                      {DOCTOR_PROFILE.phones}
                    </span>
                  </p>
                  <p className="text-[9.5px] font-medium text-[#5A5E63]" dir="ltr">
                    {DOCTOR_PROFILE.socialLabel}
                  </p>
                </div>

                <p className="shrink-0 text-xs font-bold text-[#B47971] whitespace-nowrap">
                  {DOCTOR_PROFILE.tagline}
                </p>
              </div>
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
