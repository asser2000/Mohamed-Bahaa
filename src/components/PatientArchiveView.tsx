import React, { useMemo, useState } from 'react';
import {
  Baby,
  BookOpen,
  Calendar,
  Edit3,
  Eye,
  FileText,
  FileUp,
  FlaskConical,
  HeartHandshake,
  LayoutList,
  PenTool,
  Pill,
  Plus,
  Printer,
  Save,
  Search,
  Stethoscope,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { TODAY_ISO } from '../data/mockData';
import { CLINIC_SHORT_EN, Language, VISIT_TYPE_EN } from '../i18n/translations';
import { clinicService } from '../services/clinicService';
import {
  CLINICS,
  ClinicId,
  ClinicalSketch,
  DOCUMENT_CATEGORIES,
  DocumentCategory,
  HusbandProfile,
  MedicalVisitRecord,
  Patient,
  PatientDocument,
  Prescription,
  RolePermissions,
  UserRole,
  VISIT_TYPES,
  VisitType,
} from '../types/clinic';
import { ClinicalSketchPad } from './ClinicalSketchPad';

interface PatientArchiveViewProps {
  lang: Language;
  role: UserRole;
  permissions: RolePermissions;
  patients: Patient[];
  prescriptions: Prescription[];
  selectedPatientId: string | null;
  onSelectPatient: (id: string) => void;
  onPreviewDocument: (doc: PatientDocument, patient: Patient) => void;
  onStartPrescription?: (patientId: string) => void;
  onOpenSavedPrescription?: (rxId: string) => void;
  onDataChanged: () => void;
}

export function PatientArchiveView({
  lang,
  role,
  permissions,
  patients,
  prescriptions,
  selectedPatientId,
  onSelectPatient,
  onPreviewDocument,
  onStartPrescription,
  onOpenSavedPrescription,
  onDataChanged,
}: PatientArchiveViewProps) {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocumentCategory>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Upload PDF form
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<DocumentCategory>('ملف ورقي قديم');
  const [docSummary, setDocSummary] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  // Log Visit form
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitClinic, setVisitClinic] = useState<ClinicId>('clinic_1');
  const [visitType, setVisitType] = useState<VisitType>('كشف');
  const [visitWeek, setVisitWeek] = useState('');
  const [visitSymptoms, setVisitSymptoms] = useState('');
  const [visitDiagnosis, setVisitDiagnosis] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [vitalBp, setVitalBp] = useState('');
  const [vitalWeight, setVitalWeight] = useState('');
  const [vitalHb, setVitalHb] = useState('');
  const [showVisitSketchPad, setShowVisitSketchPad] = useState(false);
  const [visitSketchDataUrl, setVisitSketchDataUrl] = useState('');
  const [visitSketchTitle, setVisitSketchTitle] = useState('');

  // History Display Mode: cards vs continuous single-file dossier
  const [historyViewMode, setHistoryViewMode] = useState<'cards' | 'dossier'>('dossier');

  // Inline Edit Visit state
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [evDate, setEvDate] = useState('');
  const [evClinic, setEvClinic] = useState<ClinicId>('clinic_1');
  const [evType, setEvType] = useState<VisitType>('كشف');
  const [evWeek, setEvWeek] = useState('');
  const [evBp, setEvBp] = useState('');
  const [evWeight, setEvWeight] = useState('');
  const [evHb, setEvHb] = useState('');
  const [evSymptoms, setEvSymptoms] = useState('');
  const [evDiagnosis, setEvDiagnosis] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [showEvSketchPad, setShowEvSketchPad] = useState(false);
  const [evSketchDataUrl, setEvSketchDataUrl] = useState('');
  const [evSketchTitle, setEvSketchTitle] = useState('');

  // Clinical Sketch Pad state
  const [showSketchPad, setShowSketchPad] = useState(false);
  const [previewSketch, setPreviewSketch] = useState<ClinicalSketch | null>(null);

  // New Patient Modal state (with Marital, Previous Deliveries, Previous Surgeries & Husband Info)
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);
  const [npName, setNpName] = useState('');
  const [npPhone, setNpPhone] = useState('');
  const [npAge, setNpAge] = useState('28');
  const [npBlood, setNpBlood] = useState('O+');
  const [npIsMarried, setNpIsMarried] = useState(true);
  const [npMarriageDate, setNpMarriageDate] = useState('');
  const [npHasGivenBirth, setNpHasGivenBirth] = useState(false);
  const [npDeliveriesCount, setNpDeliveriesCount] = useState('1');
  const [npHasSurgeries, setNpHasSurgeries] = useState(false);
  const [npSurgeriesDetails, setNpSurgeriesDetails] = useState('');
  const [npPregnant, setNpPregnant] = useState(false);
  const [npWeek, setNpWeek] = useState('');
  const [npChronic, setNpChronic] = useState('');
  const [npAllergies, setNpAllergies] = useState('');
  const [npIncludeHusband, setNpIncludeHusband] = useState(false);
  const [npHusbandName, setNpHusbandName] = useState('');
  const [npHusbandAge, setNpHusbandAge] = useState('');
  const [npHusbandPhone, setNpHusbandPhone] = useState('');
  const [npHusbandSmoker, setNpHusbandSmoker] = useState(false);
  const [npHusbandHealthIssues, setNpHusbandHealthIssues] = useState(false);
  const [npHusbandHealthDetails, setNpHusbandHealthDetails] = useState('');
  const [npHusbandReproIssues, setNpHusbandReproIssues] = useState(false);

  // Edit Existing Patient Profile History Modal
  const [editingBackground, setEditingBackground] = useState(false);
  const [ebMarried, setEbMarried] = useState(true);
  const [ebMarriageDate, setEbMarriageDate] = useState('');
  const [ebDelivered, setEbDelivered] = useState(false);
  const [ebDeliveriesCount, setEbDeliveriesCount] = useState('0');
  const [ebSurgeries, setEbSurgeries] = useState(false);
  const [ebSurgeriesDetails, setEbSurgeriesDetails] = useState('');

  // Husband Info & Linked Fertility File Form state
  const [editingHusband, setEditingHusband] = useState(false);
  const [hName, setHName] = useState('');
  const [hAge, setHAge] = useState('');
  const [hPhone, setHPhone] = useState('');
  const [hSmoker, setHSmoker] = useState(false);
  const [hSmokingDetails, setHSmokingDetails] = useState('');
  const [hHealthIssues, setHHealthIssues] = useState(false);
  const [hHealthDetails, setHHealthDetails] = useState('');
  const [hReproIssues, setHReproIssues] = useState(false);
  const [hFertilityDiag, setHFertilityDiag] = useState('');
  const [hFertilityNotes, setHFertilityNotes] = useState('');

  // Log Husband Fertility Visit Form
  const [showHusbandVisitForm, setShowHusbandVisitForm] = useState(false);
  const [hvSemen, setHvSemen] = useState('');
  const [hvDiag, setHvDiag] = useState('');
  const [hvPlan, setHvPlan] = useState('');

  const filteredPatients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.fileNumber.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        (p.husband?.fullName || '').toLowerCase().includes(q) ||
        (p.husband?.linkedFertilityFileNumber || '').toLowerCase().includes(q)
    );
  }, [patients, query]);

  const currentPatient = useMemo(() => {
    if (query.trim()) {
      const exactSelected = filteredPatients.find((p) => p.id === selectedPatientId);
      return exactSelected || filteredPatients[0] || null;
    }
    return patients.find((p) => p.id === selectedPatientId) || patients[0] || null;
  }, [patients, selectedPatientId, filteredPatients, query]);

  const documents = useMemo(() => {
    if (!currentPatient) return [];
    const list = clinicService.getPatientDocuments(currentPatient.id);
    if (categoryFilter === 'all') return list;
    return list.filter((d) => d.category === categoryFilter);
  }, [currentPatient, categoryFilter, patients]);

  const visits = useMemo(() => {
    if (!currentPatient) return [];
    return clinicService.getPatientVisits(currentPatient.id);
  }, [currentPatient, patients]);

  // Count visits by distinct dates: multiple entries on the same date count as 1 visit
  const { uniqueVisitCount, visitNumberByDate } = useMemo(() => {
    const distinctDatesAsc = Array.from(new Set(visits.map((v) => v.date))).sort((a, b) =>
      a.localeCompare(b)
    );
    const map: Record<string, number> = {};
    distinctDatesAsc.forEach((d, i) => {
      map[d] = i + 1;
    });
    return {
      uniqueVisitCount: distinctDatesAsc.length,
      visitNumberByDate: map,
    };
  }, [visits]);

  const patientPrescriptions = useMemo(() => {
    if (!currentPatient) return [];
    return prescriptions.filter((rx) => rx.patientId === currentPatient.id);
  }, [currentPatient, prescriptions]);

  const patientSketches = useMemo(() => {
    if (!currentPatient) return [];
    return clinicService.getPatientSketches(currentPatient.id);
  }, [currentPatient, patients]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const openEditBackground = () => {
    if (!currentPatient) return;
    setEbMarried(currentPatient.isMarried !== false);
    setEbMarriageDate(currentPatient.marriageDate || '');
    setEbDelivered(Boolean(currentPatient.hasGivenBirthBefore));
    setEbDeliveriesCount(String(currentPatient.previousDeliveriesCount ?? 0));
    setEbSurgeries(Boolean(currentPatient.hasPreviousSurgeries));
    setEbSurgeriesDetails(currentPatient.previousSurgeriesDetails || '');
    setEditingBackground(true);
  };

  const handleSaveBackground = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient) return;
    clinicService.updatePatient(currentPatient.id, {
      isMarried: ebMarried,
      marriageDate: ebMarried && ebMarriageDate ? ebMarriageDate : undefined,
      hasGivenBirthBefore: ebDelivered,
      previousDeliveriesCount: ebDelivered ? Number(ebDeliveriesCount) || 1 : 0,
      hasPreviousSurgeries: ebSurgeries,
      previousSurgeriesDetails: ebSurgeries ? ebSurgeriesDetails.trim() || undefined : undefined,
    });
    setEditingBackground(false);
    onDataChanged();
    showToast(isAr ? 'تم تحديث البيانات الاجتماعية والجراحية للمريضة.' : 'Updated patient history.');
  };

  const openHusbandEditor = (husband?: HusbandProfile) => {
    setHName(husband?.fullName || '');
    setHAge(husband?.age ? String(husband.age) : '');
    setHPhone(husband?.phone || '');
    setHSmoker(Boolean(husband?.isSmoker));
    setHSmokingDetails(husband?.smokingDetails || '');
    setHHealthIssues(Boolean(husband?.hasHealthIssues));
    setHHealthDetails(husband?.healthIssuesDetails || '');
    setHReproIssues(Boolean(husband?.hasReproductiveIssues));
    setHFertilityDiag(husband?.fertilityDiagnosis || '');
    setHFertilityNotes(husband?.fertilityNotes || '');
    setEditingHusband(true);
  };

  const handleSaveHusband = (e: React.FormEvent, openLinkedFileNow = false) => {
    e.preventDefault();
    if (!currentPatient || !hName.trim()) return;
    const updated = clinicService.updatePatientHusband(
      currentPatient.id,
      {
        fullName: hName.trim(),
        age: hAge ? Number(hAge) : undefined,
        phone: hPhone.trim() || undefined,
        isSmoker: hSmoker,
        smokingDetails: hSmoker ? hSmokingDetails.trim() || undefined : undefined,
        hasHealthIssues: hHealthIssues,
        healthIssuesDetails: hHealthIssues ? hHealthDetails.trim() || undefined : undefined,
        hasReproductiveIssues: hReproIssues || openLinkedFileNow,
        fertilityDiagnosis: hFertilityDiag.trim() || undefined,
        fertilityNotes: hFertilityNotes.trim() || undefined,
      },
      openLinkedFileNow || hReproIssues
    );
    setEditingHusband(false);
    onDataChanged();
    showToast(
      updated?.husband?.linkedFertilityFileNumber
        ? isAr
          ? `تم حفظ بيانات الزوج وربط ملف الخصوبة رقم ${updated.husband.linkedFertilityFileNumber}`
          : `Saved husband profile & linked file ${updated.husband.linkedFertilityFileNumber}`
        : isAr
        ? 'تم حفظ بيانات الزوج في ملف الزوجة.'
        : 'Husband information saved.'
    );
  };

  const handleAddHusbandVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || !hvDiag.trim()) return;
    clinicService.addHusbandFertilityVisit(currentPatient.id, {
      date: TODAY_ISO,
      semenAnalysisSummary: hvSemen.trim() || undefined,
      diagnosis: hvDiag.trim(),
      treatmentPlan: hvPlan.trim() || 'متابعة دورية',
    });
    setHvSemen('');
    setHvDiag('');
    setHvPlan('');
    setShowHusbandVisitForm(false);
    onDataChanged();
    showToast(isAr ? 'تم تسجيل متابعة الزوج في ملف الخصوبة المرتبط.' : 'Husband visit recorded.');
  };

  const handleUploadDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || !docTitle.trim()) return;

    const saveDoc = (previewDataUrl?: string) => {
      const isImage = docFile?.type.startsWith('image/');
      clinicService.uploadPatientDocument({
        patientId: currentPatient.id,
        title: docTitle.trim(),
        category: docCategory,
        fileName: docFile ? docFile.name : `${docTitle.trim().slice(0, 24)}.pdf`,
        fileSize: docFile ? `${Math.max(1, Math.round(docFile.size / 1024))} KB` : '1.4 MB',
        fileType: isImage ? 'image' : 'pdf',
        previewDataUrl,
        summaryNote: docSummary.trim() || 'ملف مرفق في أرشيف المريضة.',
        uploadedBy:
          role === 'doctor' || role === 'admin'
            ? 'د. محمد أحمد بهاء الدين'
            : role === 'reception_1'
            ? 'استقبال عيادة المعادي'
            : 'استقبال عيادة التجمع',
      });
      setDocTitle('');
      setDocSummary('');
      setDocFile(null);
      setShowUploadForm(false);
      onDataChanged();
      showToast(isAr ? 'تم حفظ الملف في أرشيف المريضة.' : 'Document saved to patient archive.');
    };

    if (docFile) {
      const reader = new FileReader();
      reader.onload = () => saveDoc(typeof reader.result === 'string' ? reader.result : undefined);
      reader.readAsDataURL(docFile);
    } else {
      saveDoc();
    }
  };

  const handleAddVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPatient || !visitDiagnosis.trim()) return;
    const isPreg = visitType === 'متابعة حمل' || currentPatient.isPregnant;
    try {
      clinicService.createMedicalVisit({
        patientId: currentPatient.id,
        date: TODAY_ISO,
        clinicId: visitClinic,
        visitType,
        isPregnancyFollowUp: isPreg,
        pregnancyWeek: isPreg && visitWeek ? Number(visitWeek) : currentPatient.currentPregnancyWeek,
        symptoms: visitSymptoms.trim() || 'متابعة دورية',
        diagnosis: visitDiagnosis.trim(),
        clinicalNotes: visitNotes.trim(),
        vitals: {
          bp: vitalBp.trim() || undefined,
          weight: vitalWeight.trim() || undefined,
          hb: vitalHb.trim() || undefined,
        },
        sketchDataUrl: visitSketchDataUrl || undefined,
        sketchTitle: visitSketchDataUrl ? visitSketchTitle || 'رسم توضيحي للزيارة' : undefined,
        linkedDocumentIds: [],
      });
      setShowVisitForm(false);
      setVisitSymptoms('');
      setVisitDiagnosis('');
      setVisitNotes('');
      setVitalBp('');
      setVitalWeight('');
      setVitalHb('');
      setVisitSketchDataUrl('');
      setVisitSketchTitle('');
      setShowVisitSketchPad(false);
      onDataChanged();
      showToast(isAr ? 'تم تسجيل الزيارة في التاريخ المرضي.' : 'Visit recorded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر حفظ الزيارة');
    }
  };

  const openVisitEditor = (visit: MedicalVisitRecord) => {
    setEditingVisitId(visit.id);
    setEvDate(visit.date);
    setEvClinic(visit.clinicId);
    setEvType(visit.visitType);
    setEvWeek(visit.pregnancyWeek ? String(visit.pregnancyWeek) : '');
    setEvBp(visit.vitals?.bp || '');
    setEvWeight(visit.vitals?.weight || '');
    setEvHb(visit.vitals?.hb || '');
    setEvSymptoms(visit.symptoms || '');
    setEvDiagnosis(visit.diagnosis || '');
    setEvNotes(visit.clinicalNotes || '');
    setEvSketchDataUrl(visit.sketchDataUrl || '');
    setEvSketchTitle(visit.sketchTitle || '');
    setShowEvSketchPad(false);
  };

  const handleSaveEditedVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVisitId || !evDiagnosis.trim()) return;
    try {
      clinicService.updateMedicalVisit(editingVisitId, {
        date: evDate || TODAY_ISO,
        clinicId: evClinic,
        visitType: evType,
        isPregnancyFollowUp: evType === 'متابعة حمل',
        pregnancyWeek: evWeek ? Number(evWeek) : undefined,
        symptoms: evSymptoms.trim(),
        diagnosis: evDiagnosis.trim(),
        clinicalNotes: evNotes.trim(),
        vitals: {
          bp: evBp.trim() || undefined,
          weight: evWeight.trim() || undefined,
          hb: evHb.trim() || undefined,
        },
        sketchDataUrl: evSketchDataUrl || '',
        sketchTitle: evSketchDataUrl ? evSketchTitle || 'رسم توضيحي للزيارة' : undefined,
      });
      setEditingVisitId(null);
      setShowEvSketchPad(false);
      onDataChanged();
      showToast(isAr ? 'تم حفظ تعديلات الزيارة الطبية بنجاح.' : 'Visit record updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر حفظ التعديلات');
    }
  };

  const handleSaveSketch = (payload: { title: string; notes: string; imageDataUrl: string }) => {
    if (!currentPatient) return;
    try {
      clinicService.saveClinicalSketch({
        patientId: currentPatient.id,
        date: TODAY_ISO,
        title: payload.title,
        notes: payload.notes,
        imageDataUrl: payload.imageDataUrl,
        createdBy:
          role === 'doctor' || role === 'admin'
            ? 'د. محمد أحمد بهاء الدين'
            : 'طاقم العيادة',
      });
      setShowSketchPad(false);
      onDataChanged();
      showToast(isAr ? 'تم حفظ الرسم التوضيحي داخل سجل المريضة.' : 'Clinical sketch saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر حفظ الرسمة');
    }
  };

  const handleDeleteSketch = (sketchId: string) => {
    clinicService.deleteClinicalSketch(sketchId);
    if (previewSketch?.id === sketchId) setPreviewSketch(null);
    onDataChanged();
    showToast(isAr ? 'تم حذف الرسم التوضيحي من السجل.' : 'Sketch deleted.');
  };

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!npName.trim() || !npPhone.trim()) return;

    const husbandPayload: HusbandProfile | undefined =
      npIsMarried && npIncludeHusband && npHusbandName.trim()
        ? {
            fullName: npHusbandName.trim(),
            age: npHusbandAge ? Number(npHusbandAge) : undefined,
            phone: npHusbandPhone.trim() || undefined,
            isSmoker: npHusbandSmoker,
            hasHealthIssues: npHusbandHealthIssues,
            healthIssuesDetails: npHusbandHealthIssues
              ? npHusbandHealthDetails.trim() || undefined
              : undefined,
            hasReproductiveIssues: npHusbandReproIssues,
            linkedFertilityFileNumber: npHusbandReproIssues
              ? `HS-2026-${101 + patients.length}`
              : undefined,
            fertilityVisits: [],
          }
        : undefined;

    const created = clinicService.createPatient({
      fullName: npName.trim(),
      phone: npPhone.trim(),
      age: Number(npAge) || 28,
      bloodType: npBlood,
      isMarried: npIsMarried,
      marriageDate: npIsMarried && npMarriageDate ? npMarriageDate : undefined,
      hasGivenBirthBefore: npHasGivenBirth,
      previousDeliveriesCount: npHasGivenBirth ? Number(npDeliveriesCount) || 1 : 0,
      hasPreviousSurgeries: npHasSurgeries,
      previousSurgeriesDetails: npHasSurgeries
        ? npSurgeriesDetails.trim() || undefined
        : undefined,
      isPregnant: npPregnant,
      currentPregnancyWeek: npPregnant && npWeek ? Number(npWeek) : undefined,
      chronicConditions: npChronic
        .split('،')
        .map((s) => s.trim())
        .filter(Boolean),
      allergies: npAllergies
        .split('،')
        .map((s) => s.trim())
        .filter(Boolean),
      husband: husbandPayload,
    });
    setShowNewPatientModal(false);
    setNpName('');
    setNpPhone('');
    setNpMarriageDate('');
    setNpHasGivenBirth(false);
    setNpDeliveriesCount('1');
    setNpHasSurgeries(false);
    setNpSurgeriesDetails('');
    setNpChronic('');
    setNpAllergies('');
    setNpIncludeHusband(false);
    setNpHusbandName('');
    setNpHusbandAge('');
    setNpHusbandPhone('');
    setNpHusbandSmoker(false);
    setNpHusbandHealthIssues(false);
    setNpHusbandHealthDetails('');
    setNpHusbandReproIssues(false);
    setQuery('');
    onDataChanged();
    onSelectPatient(created.id);
    showToast(
      isAr ? `تم إنشاء ملف جديد برقم ${created.fileNumber}` : `Created file ${created.fileNumber}`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {isAr ? 'سجل المرضى والتاريخ الطبي' : 'Patient Lookup & Medical Records'}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {isAr
              ? 'ابحث بالاسم أو رقم الهاتف ليظهر ملف المريضة وتاريخها المرضي وملفات الـ PDF وبيانات الزوج مباشرة'
              : 'Search by patient name or phone to view full medical history, PDFs, prescriptions & husband file'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewPatientModal(true)}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#6E4E4E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
        >
          <UserPlus className="h-4 w-4" />
          <span>{isAr ? 'فتح ملف مريضة جديدة' : 'New Patient File'}</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-[#D4B7B2] bg-[#FAF1EF] px-4 py-3 text-sm font-medium text-[#5C3D3D] dark:border-[#7B5656] dark:bg-stone-900 dark:text-[#E5C4BE]">
          {feedback}
        </div>
      )}

      {/* TOP SEARCH BAR & SIMPLE PATIENT PICKER */}
      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <label
          htmlFor="archive-top-search"
          className="block text-xs font-bold text-stone-700 dark:text-stone-300"
        >
          {isAr
            ? '1. ابحثي باسم المريضة أو رقم الهاتف (أو رقم الملف / ملف الزوج)'
            : '1. Enter Patient Name or Phone Number'}
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-5 w-5 text-stone-400" />
          <input
            id="archive-top-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'اكتب اسم المريضة (مثال: نورهان أو مريم) أو رقم الهاتف 010...'
                : 'Type patient name, phone, or file #...'
            }
            className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2.5 pr-11 pl-10 text-sm font-medium text-stone-900 focus:border-[#7B5656] focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-3 top-2.5 rounded p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Clean Matching Patients Strip */}
        <div className="mt-3">
          {filteredPatients.length === 0 ? (
            <p className="py-3 text-center text-xs text-stone-500">
              {isAr
                ? `لا توجد ملفات مطابقة لـ "${query}". يمكنك فتح ملف مريضة جديدة من الزر بالأعلى.`
                : 'No matching patients found.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredPatients.slice(0, query.trim() ? 12 : 8).map((p) => {
                const isActive = currentPatient?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectPatient(p.id);
                      setEditingHusband(false);
                      setEditingBackground(false);
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-right transition-colors ${
                      isActive
                        ? 'border-[#6E4E4E] bg-[#FAF1EF] text-[#5C3D3D] dark:border-[#B47971] dark:bg-[#3A2828] dark:text-[#E5C4BE]'
                        : 'border-stone-200 bg-stone-50/80 text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    <UserCheck
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#6E4E4E] dark:text-[#DFB6AE]' : 'text-stone-400'
                      }`}
                    />
                    <span className="text-xs font-bold">{p.fullName}</span>
                    <span className="font-mono text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                      {p.phone}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* STEP 2: SELECTED PATIENT SUMMARY & CLEAN DATA/HISTORY */}
      {currentPatient && (
        <div className="space-y-5">
          {/* Patient Overview Card */}
          <section className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-start dark:border-stone-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#B47971] tabular-nums">
                    {currentPatient.fileNumber}
                  </span>
                  {currentPatient.husband?.linkedFertilityFileNumber && (
                    <>
                      <span className="text-stone-300 dark:text-stone-600">·</span>
                      <span className="font-mono font-semibold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                        {isAr ? 'ملف الزوج المرتبط:' : 'Husband File:'}{' '}
                        {currentPatient.husband.linkedFertilityFileNumber}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-xl font-bold text-stone-900 dark:text-stone-100">
                  {currentPatient.fullName}
                </h3>
                <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-stone-400">
                  {isAr ? `العمر: ${currentPatient.age} سنة` : `Age: ${currentPatient.age}`} ·{' '}
                  {currentPatient.phone} ·{' '}
                  {isAr ? 'فصيلة الدم:' : 'Blood:'} {currentPatient.bloodType || '-'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openEditBackground}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تعديل البيانات الأساسية' : 'Edit Info'}</span>
                </button>
                {permissions.canBuildPrescriptions && onStartPrescription && (
                  <button
                    type="button"
                    onClick={() => onStartPrescription(currentPatient.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                  >
                    <Pill className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إنشاء روشتة لهذه المريضة' : 'Write Rx'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Key Patient Background Details */}
            <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="text-stone-500 dark:text-stone-400">
                  {isAr ? 'الزواج والإنجاب السابق' : 'Marriage & Prior Births'}
                </span>
                <p className="mt-1 font-semibold text-stone-900 dark:text-stone-100">
                  {currentPatient.isMarried === false
                    ? isAr
                      ? 'غير متزوجة'
                      : 'Unmarried'
                    : isAr
                    ? `متزوجة${currentPatient.marriageDate ? ` (${currentPatient.marriageDate})` : ''}`
                    : `Married${currentPatient.marriageDate ? ` (${currentPatient.marriageDate})` : ''}`}
                </p>
                <p className="mt-0.5 text-stone-600 tabular-nums dark:text-stone-400">
                  {currentPatient.hasGivenBirthBefore
                    ? isAr
                      ? `خلفت من قبل (${currentPatient.previousDeliveriesCount ?? 1} ولادة)`
                      : `Prior births (${currentPatient.previousDeliveriesCount ?? 1})`
                    : isAr
                    ? 'لم تنجب من قبل'
                    : 'No prior births'}
                </p>
              </div>

              <div>
                <span className="text-stone-500 dark:text-stone-400">
                  {isAr ? 'حالة الحمل الحالية' : 'Current Pregnancy'}
                </span>
                {currentPatient.isPregnant ? (
                  <p className="mt-1 font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                    <Baby className="ml-1 inline h-3.5 w-3.5" />
                    {isAr
                      ? `حامل — الأسبوع ${currentPatient.currentPregnancyWeek ?? '-'}`
                      : `Pregnant — W${currentPatient.currentPregnancyWeek ?? '-'}`}
                    {currentPatient.eddDate ? ` · ${currentPatient.eddDate}` : ''}
                  </p>
                ) : (
                  <p className="mt-1 font-semibold text-stone-800 dark:text-stone-200">
                    {isAr ? 'غير حامل · متابعة نساء' : 'Non-pregnant · GYN'}
                  </p>
                )}
              </div>

              <div>
                <span className="text-stone-500 dark:text-stone-400">
                  {isAr ? 'العمليات الجراحية السابقة' : 'Previous Surgeries'}
                </span>
                <p className="mt-1 font-semibold text-stone-900 dark:text-stone-100">
                  {currentPatient.hasPreviousSurgeries
                    ? currentPatient.previousSurgeriesDetails ||
                      (isAr ? 'نعم — توجد عمليات سابقة' : 'Yes')
                    : isAr
                    ? 'لا توجد عمليات سابقة'
                    : 'None'}
                </p>
              </div>

              <div>
                <span className="text-stone-500 dark:text-stone-400">
                  {isAr ? 'الحساسية والأمراض المزمنة' : 'Allergies & Chronic'}
                </span>
                <p
                  className={`mt-1 font-semibold ${
                    currentPatient.allergies.length > 0
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {currentPatient.allergies.length > 0
                    ? `${isAr ? 'حساسية: ' : 'Allergy: '}${currentPatient.allergies.join('، ')}`
                    : isAr
                    ? 'لا توجد حساسية'
                    : 'No allergies'}
                </p>
                {currentPatient.chronicConditions.length > 0 && (
                  <p className="mt-0.5 text-stone-600 dark:text-stone-400">
                    {currentPatient.chronicConditions.join('، ')}
                  </p>
                )}
              </div>
            </div>

            {editingBackground && (
              <form
                onSubmit={handleSaveBackground}
                className="mt-4 grid grid-cols-1 gap-3 border-t border-stone-100 pt-4 sm:grid-cols-3 dark:border-stone-800"
              >
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={ebMarried}
                      onChange={(e) => setEbMarried(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'متزوجة' : 'Married'}</span>
                  </label>
                  {ebMarried && (
                    <input
                      type="date"
                      value={ebMarriageDate}
                      onChange={(e) => setEbMarriageDate(e.target.value)}
                      className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={ebDelivered}
                      onChange={(e) => setEbDelivered(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'خلفت من قبل' : 'Given Birth Before'}</span>
                  </label>
                  {ebDelivered && (
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={ebDeliveriesCount}
                      onChange={(e) => setEbDeliveriesCount(e.target.value)}
                      placeholder={isAr ? 'عدد الولادات' : 'Deliveries count'}
                      className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={ebSurgeries}
                      onChange={(e) => setEbSurgeries(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'توجد عمليات سابقة' : 'Previous Surgeries'}</span>
                  </label>
                  {ebSurgeries && (
                    <input
                      type="text"
                      value={ebSurgeriesDetails}
                      onChange={(e) => setEbSurgeriesDetails(e.target.value)}
                      placeholder={isAr ? 'تفاصيل العمليات...' : 'Surgery details...'}
                      className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  )}
                </div>

                <div className="flex justify-end gap-2 sm:col-span-3">
                  <button
                    type="button"
                    onClick={() => setEditingBackground(false)}
                    className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#6E4E4E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                  >
                    {isAr ? 'حفظ التعديلات' : 'Save Info'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Quick-Jump Section Bar (Full Record Stacked Vertically Below) */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/90 p-2 dark:border-stone-800 dark:bg-stone-900">
            <span className="px-2 text-[11px] font-bold text-stone-500 dark:text-stone-400">
              {isAr ? 'أقسام السجل الكامل:' : 'Full Record:'}
            </span>
            {permissions.canViewMedicalHistory && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToSection('record-visits')}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#6E4E4E] hover:text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
                >
                  {isAr ? `الزيارات (${uniqueVisitCount})` : `Visits (${uniqueVisitCount})`}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('record-sketches')}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#6E4E4E] hover:text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
                >
                  {isAr
                    ? `الرسومات التوضيحية (${patientSketches.length})`
                    : `Sketches (${patientSketches.length})`}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => scrollToSection('record-documents')}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#6E4E4E] hover:text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              {isAr
                ? `الملفات والـ PDF (${clinicService.getPatientDocuments(currentPatient.id).length})`
                : `PDF Archive (${clinicService.getPatientDocuments(currentPatient.id).length})`}
            </button>
            {(permissions.canViewMedicalHistory || permissions.canBuildPrescriptions) && (
              <button
                type="button"
                onClick={() => scrollToSection('record-prescriptions')}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#6E4E4E] hover:text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
              >
                {isAr
                  ? `الروشتات (${patientPrescriptions.length})`
                  : `Prescriptions (${patientPrescriptions.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollToSection('record-husband')}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#6E4E4E] hover:text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              {isAr ? 'بيانات الزوج والخصوبة' : 'Husband & Fertility'}
            </button>
          </div>

          {/* 1. Medical History Timeline (Stacked + Editable by Doctor) */}
          {permissions.canViewMedicalHistory && (
            <section
              id="record-visits"
              className="scroll-mt-20 space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                <h4 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
                  <Stethoscope className="h-5 w-5 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                  <span>
                    {isAr
                      ? `التاريخ المرضي والزيارات (${uniqueVisitCount})`
                      : `Medical History & Visits (${uniqueVisitCount})`}
                  </span>
                </h4>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Switch between Single Continuous File reading mode vs individual cards */}
                  <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-stone-700 dark:bg-stone-800">
                    <button
                      type="button"
                      onClick={() => setHistoryViewMode('dossier')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        historyViewMode === 'dossier'
                          ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-700 dark:text-[#DFB6AE]'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{isAr ? 'قراءة كملف واحد' : 'Single File'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryViewMode('cards')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        historyViewMode === 'cards'
                          ? 'bg-white text-[#6E4E4E] shadow-sm dark:bg-stone-700 dark:text-[#DFB6AE]'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                      }`}
                    >
                      <LayoutList className="h-3.5 w-3.5" />
                      <span>{isAr ? 'بطاقات' : 'Cards'}</span>
                    </button>
                  </div>

                  {permissions.canEditMedicalHistory && (
                    <button
                      type="button"
                      onClick={() => setShowVisitForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>
                        {showVisitForm
                          ? isAr
                            ? 'إلغاء'
                            : 'Cancel'
                          : isAr
                          ? 'تسجيل زيارة جديدة'
                          : 'Log New Visit'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              {showVisitForm && permissions.canEditMedicalHistory && (
                <form
                  onSubmit={handleAddVisit}
                  className="rounded-xl border border-[#C7A9A4] bg-white p-5 space-y-4 dark:border-[#7B5656] dark:bg-stone-900"
                >
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    {isAr ? 'تدوين زيارة كشف جديدة' : 'Log New Clinical Visit'}
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      value={visitClinic}
                      onChange={(e) => setVisitClinic(e.target.value as ClinicId)}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      <option value="clinic_1">{CLINICS.clinic_1.shortName}</option>
                      <option value="clinic_2">{CLINICS.clinic_2.shortName}</option>
                    </select>
                    <select
                      value={visitType}
                      onChange={(e) => setVisitType(e.target.value as VisitType)}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      {VISIT_TYPES.map((vt) => (
                        <option key={vt} value={vt}>
                          {isAr ? vt : VISIT_TYPE_EN[vt]}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={visitWeek}
                      onChange={(e) => setVisitWeek(e.target.value)}
                      placeholder={isAr ? 'أسبوع الحمل (إن وجد)' : 'Pregnancy Week'}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={vitalBp}
                      onChange={(e) => setVitalBp(e.target.value)}
                      placeholder="BP (120/80)"
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={vitalWeight}
                      onChange={(e) => setVitalWeight(e.target.value)}
                      placeholder={isAr ? 'الوزن' : 'Weight'}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={vitalHb}
                      onChange={(e) => setVitalHb(e.target.value)}
                      placeholder="Hb"
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={visitSymptoms}
                      onChange={(e) => setVisitSymptoms(e.target.value)}
                      placeholder={isAr ? 'الأعراض...' : 'Symptoms...'}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      required
                      value={visitDiagnosis}
                      onChange={(e) => setVisitDiagnosis(e.target.value)}
                      placeholder={isAr ? 'التشخيص *' : 'Diagnosis *'}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={visitNotes}
                    onChange={(e) => setVisitNotes(e.target.value)}
                    placeholder={isAr ? 'ملاحظات الطبيب...' : 'Clinical notes...'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />

                  {/* Attach Hand-Drawn Sketch Directly Inside the Visit Entry */}
                  <div className="space-y-3 rounded-xl border border-dashed border-[#C7A9A4] bg-[#FAF7F6] p-3.5 dark:border-[#7B5656] dark:bg-stone-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                        <PenTool className="h-4 w-4" />
                        <span>
                          {isAr
                            ? 'رسم توضيحي مرفق مع الزيارة (اختياري)'
                            : 'Attach Clinical Sketch to Visit (optional)'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowVisitSketchPad((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C7A9A4] bg-white px-3 py-1.5 text-xs font-bold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-[#7B5656] dark:bg-stone-900 dark:text-[#DFB6AE]"
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        <span>
                          {showVisitSketchPad
                            ? isAr
                              ? 'إخفاء لوحة الرسم'
                              : 'Hide Sketch Pad'
                            : visitSketchDataUrl
                            ? isAr
                              ? 'إعادة رسم / استبدال'
                              : 'Redraw Sketch'
                            : isAr
                            ? 'إضافة رسم توضيحي باليد'
                            : 'Draw Sketch'}
                        </span>
                      </button>
                    </div>

                    {visitSketchDataUrl && !showVisitSketchPad && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white p-2.5 dark:border-stone-700 dark:bg-stone-900">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={visitSketchDataUrl}
                            alt={visitSketchTitle || 'رسم توضيحي'}
                            className="h-16 w-28 shrink-0 rounded border border-stone-200 bg-white object-contain"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-stone-800 dark:text-stone-100">
                              {visitSketchTitle || (isAr ? 'رسم توضيحي للزيارة' : 'Visit Sketch')}
                            </p>
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                              {isAr ? 'جاهز للحفظ مع هذه الزيارة' : 'Ready to save with visit'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVisitSketchDataUrl('');
                            setVisitSketchTitle('');
                          }}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          title={isAr ? 'إزالة الرسمة' : 'Remove sketch'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    {showVisitSketchPad && (
                      <ClinicalSketchPad
                        lang={lang}
                        compact
                        saveButtonLabel={isAr ? 'إرفاق الرسمة بالزيارة' : 'Attach Sketch to Visit'}
                        onCancel={() => setShowVisitSketchPad(false)}
                        onSave={({ title, imageDataUrl }) => {
                          setVisitSketchDataUrl(imageDataUrl);
                          setVisitSketchTitle(title);
                          setShowVisitSketchPad(false);
                        }}
                      />
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowVisitForm(false);
                        setShowVisitSketchPad(false);
                      }}
                      className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-300"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                    >
                      {isAr ? 'حفظ الزيارة' : 'Save Visit'}
                    </button>
                  </div>
                </form>
              )}

              {visits.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-stone-900">
                  <Stethoscope className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                  <p className="mt-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'لا توجد زيارات مسجلة بعد' : 'No recorded visits'}
                  </p>
                </div>
              ) : (
                <div
                  className={
                    historyViewMode === 'dossier'
                      ? 'overflow-hidden rounded-xl border border-[#DFD2CE] bg-white shadow-sm dark:border-stone-700 dark:bg-stone-900'
                      : 'space-y-3'
                  }
                >
                  {historyViewMode === 'dossier' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#B99892] bg-[#FAF6F4] px-5 py-3 dark:border-[#7B5656] dark:bg-stone-800/70">
                      <div className="text-xs">
                        <span className="font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                          {isAr ? 'الملف الطبي المتكامل — ' : 'Unified Medical Chart — '}
                          {currentPatient.fullName}
                        </span>
                        <span className="mr-2 font-mono text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                          ({currentPatient.fileNumber})
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                        {isAr
                          ? `إجمالي الزيارات: ${uniqueVisitCount}${
                              visits.length > uniqueVisitCount
                                ? ` (${visits.length} سجلات في نفس اليوم/الأيام)`
                                : ''
                            }`
                          : `${uniqueVisitCount} visit${uniqueVisitCount === 1 ? '' : 's'}${
                              visits.length > uniqueVisitCount ? ` (${visits.length} entries)` : ''
                            }`}
                      </span>
                    </div>
                  )}

                  <div className={historyViewMode === 'dossier' ? 'divide-y divide-[#E8DEDC] dark:divide-stone-700' : 'space-y-3'}>
                    {visits.map((visit) => {
                      const allDocs = clinicService.getPatientDocuments(currentPatient.id);
                      const linkedDocs = allDocs.filter((d) =>
                        visit.linkedDocumentIds.includes(d.id)
                      );
                      const isEditing = editingVisitId === visit.id;
                      const isDossier = historyViewMode === 'dossier';
                      return (
                        <div
                          key={visit.id}
                          className={
                            isDossier
                              ? 'px-5 py-5 transition-colors hover:bg-[#FCF9F8] dark:hover:bg-stone-800/30'
                              : 'rounded-xl border border-stone-200 bg-stone-50/40 p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-800/30'
                          }
                        >
                          {isEditing ? (
                            <form onSubmit={handleSaveEditedVisit} className="space-y-3">
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                                <input
                                  type="date"
                                  required
                                  value={evDate}
                                  onChange={(e) => setEvDate(e.target.value)}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                                <select
                                  value={evClinic}
                                  onChange={(e) => setEvClinic(e.target.value as ClinicId)}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                >
                                  <option value="clinic_1">{CLINICS.clinic_1.shortName}</option>
                                  <option value="clinic_2">{CLINICS.clinic_2.shortName}</option>
                                </select>
                                <select
                                  value={evType}
                                  onChange={(e) => setEvType(e.target.value as VisitType)}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                >
                                  {VISIT_TYPES.map((vt) => (
                                    <option key={vt} value={vt}>
                                      {isAr ? vt : VISIT_TYPE_EN[vt]}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="number"
                                  value={evWeek}
                                  onChange={(e) => setEvWeek(e.target.value)}
                                  placeholder={isAr ? 'أسبوع الحمل' : 'Pregnancy Wk'}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                              </div>
                              <div className="grid grid-cols-3 gap-3">
                                <input
                                  type="text"
                                  value={evBp}
                                  onChange={(e) => setEvBp(e.target.value)}
                                  placeholder="BP (120/80)"
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                                <input
                                  type="text"
                                  value={evWeight}
                                  onChange={(e) => setEvWeight(e.target.value)}
                                  placeholder={isAr ? 'الوزن' : 'Weight'}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                                <input
                                  type="text"
                                  value={evHb}
                                  onChange={(e) => setEvHb(e.target.value)}
                                  placeholder="Hb"
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                              </div>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <input
                                  type="text"
                                  value={evSymptoms}
                                  onChange={(e) => setEvSymptoms(e.target.value)}
                                  placeholder={isAr ? 'الأعراض' : 'Symptoms'}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                                <input
                                  type="text"
                                  required
                                  value={evDiagnosis}
                                  onChange={(e) => setEvDiagnosis(e.target.value)}
                                  placeholder={isAr ? 'التشخيص *' : 'Diagnosis *'}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                />
                              </div>
                              <textarea
                                rows={2}
                                value={evNotes}
                                onChange={(e) => setEvNotes(e.target.value)}
                                placeholder={isAr ? 'ملاحظات الطبيب...' : 'Clinical notes...'}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                              />

                              {/* Edit Visit Sketch Attachment */}
                              <div className="space-y-2.5 rounded-lg border border-dashed border-[#C7A9A4] bg-[#FAF7F6] p-3 dark:border-[#7B5656] dark:bg-stone-800/40">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                                    <PenTool className="h-3.5 w-3.5" />
                                    <span>{isAr ? 'الرسم التوضيحي للزيارة' : 'Visit Sketch'}</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setShowEvSketchPad((v) => !v)}
                                    className="rounded-lg border border-[#C7A9A4] bg-white px-2.5 py-1 text-xs font-bold text-[#6E4E4E] dark:border-[#7B5656] dark:bg-stone-900 dark:text-[#DFB6AE]"
                                  >
                                    {showEvSketchPad
                                      ? isAr
                                        ? 'إخفاء اللوحة'
                                        : 'Hide Pad'
                                      : evSketchDataUrl
                                      ? isAr
                                        ? 'استبدال الرسمة'
                                        : 'Replace Sketch'
                                      : isAr
                                      ? 'إضافة رسمة'
                                      : 'Add Sketch'}
                                  </button>
                                </div>

                                {evSketchDataUrl && !showEvSketchPad && (
                                  <div className="flex items-center justify-between gap-3 rounded border border-stone-200 bg-white p-2 dark:border-stone-700 dark:bg-stone-900">
                                    <img
                                      src={evSketchDataUrl}
                                      alt={evSketchTitle || 'رسم توضيحي'}
                                      className="h-14 w-24 rounded border border-stone-200 bg-white object-contain"
                                    />
                                    <span className="flex-1 truncate text-xs font-semibold text-stone-700 dark:text-stone-200">
                                      {evSketchTitle || (isAr ? 'رسم توضيحي للزيارة' : 'Visit Sketch')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEvSketchDataUrl('');
                                        setEvSketchTitle('');
                                      }}
                                      className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                                      title={isAr ? 'إزالة الرسمة' : 'Remove'}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}

                                {showEvSketchPad && (
                                  <ClinicalSketchPad
                                    lang={lang}
                                    compact
                                    saveButtonLabel={isAr ? 'اعتماد الرسمة مع الزيارة' : 'Use Sketch'}
                                    onCancel={() => setShowEvSketchPad(false)}
                                    onSave={({ title, imageDataUrl }) => {
                                      setEvSketchDataUrl(imageDataUrl);
                                      setEvSketchTitle(title);
                                      setShowEvSketchPad(false);
                                    }}
                                  />
                                )}
                              </div>

                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingVisitId(null);
                                    setShowEvSketchPad(false);
                                  }}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                                >
                                  {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#5A3E3E]"
                                >
                                  <Save className="h-3.5 w-3.5" />
                                  <span>{isAr ? 'حفظ التعديل' : 'Save Changes'}</span>
                                </button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  {isDossier && (
                                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-[#FAF1EF] px-1.5 font-mono text-[10.5px] font-bold text-[#6E4E4E] tabular-nums dark:bg-[#3A2828] dark:text-[#DFB6AE]">
                                      #{visitNumberByDate[visit.date] || 1}
                                    </span>
                                  )}
                                  <Calendar className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
                                  <span className="font-mono text-sm font-bold text-stone-900 tabular-nums dark:text-stone-100">
                                    {visit.date}
                                  </span>
                                  <span className="text-xs text-stone-400">·</span>
                                  <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                                    {isAr
                                      ? CLINICS[visit.clinicId].shortName
                                      : CLINIC_SHORT_EN[visit.clinicId]}
                                  </span>
                                  <span className="text-xs text-stone-400">·</span>
                                  <span className="text-xs font-semibold text-[#6E4E4E] dark:text-[#DFB6AE]">
                                    {isAr ? visit.visitType : VISIT_TYPE_EN[visit.visitType]}
                                    {visit.isPregnancyFollowUp && visit.pregnancyWeek
                                      ? ` · W${visit.pregnancyWeek}`
                                      : ''}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  {visit.vitals &&
                                    (visit.vitals.bp || visit.vitals.weight || visit.vitals.hb) && (
                                      <span className="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                                        BP {visit.vitals.bp || '-'} · Wt {visit.vitals.weight || '-'} · Hb{' '}
                                        {visit.vitals.hb || '-'}
                                      </span>
                                    )}
                                  {permissions.canEditMedicalHistory && (
                                    <button
                                      type="button"
                                      onClick={() => openVisitEditor(visit)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-stone-700 dark:bg-stone-800 dark:text-[#DFB6AE]"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="mt-1 space-y-1.5 text-sm">
                                <p className="font-bold text-stone-900 dark:text-stone-100">
                                  <span className="text-xs font-semibold text-[#8A5E5A] dark:text-[#DFB6AE]">
                                    {isAr ? 'التشخيص: ' : 'Dx: '}
                                  </span>
                                  {visit.diagnosis}
                                </p>
                                {visit.symptoms && (
                                  <p className="text-xs text-stone-600 dark:text-stone-400">
                                    <span className="font-semibold text-stone-700 dark:text-stone-300">
                                      {isAr ? 'الأعراض: ' : 'Symptoms: '}
                                    </span>
                                    {visit.symptoms}
                                  </p>
                                )}
                                {visit.clinicalNotes && (
                                  <p className="whitespace-pre-line text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                    {visit.clinicalNotes}
                                  </p>
                                )}

                                {/* Attached Hand-Drawn Clinical Sketch inside the Visit */}
                                {visit.sketchDataUrl && (
                                  <div className="pt-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewSketch({
                                          id: `visit-sk-${visit.id}`,
                                          patientId: visit.patientId,
                                          date: visit.date,
                                          title:
                                            visit.sketchTitle ||
                                            (isAr ? 'رسم توضيحي للزيارة' : 'Visit Sketch'),
                                          imageDataUrl: visit.sketchDataUrl!,
                                          createdBy: 'د. محمد أحمد بهاء الدين',
                                        })
                                      }
                                      className="inline-flex flex-col items-start gap-1.5 rounded-xl border border-[#DFD2CE] bg-white p-2 text-right transition hover:border-[#6E4E4E] dark:border-stone-700 dark:bg-stone-900"
                                    >
                                      <img
                                        src={visit.sketchDataUrl}
                                        alt={visit.sketchTitle || 'رسم توضيحي للزيارة'}
                                        className="h-32 w-56 rounded bg-white object-contain"
                                      />
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E4E4E] dark:text-[#DFB6AE]">
                                        <PenTool className="h-3 w-3" />
                                        <span>
                                          {visit.sketchTitle ||
                                            (isAr ? 'رسم توضيحي مرفق — اضغط للتكبير' : 'Attached sketch — click to zoom')}
                                        </span>
                                      </span>
                                    </button>
                                  </div>
                                )}

                                {(visit.prescriptionId || linkedDocs.length > 0) && (
                                  <div className="flex flex-wrap items-center gap-2 pt-2">
                                    {visit.prescriptionId &&
                                      permissions.canBuildPrescriptions &&
                                      onOpenSavedPrescription && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenSavedPrescription(visit.prescriptionId!)}
                                          className="inline-flex items-center gap-1 rounded border border-[#C7A9A4] bg-[#FAF1EF] px-2.5 py-1 text-xs font-semibold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:border-[#7B5656] dark:bg-[#3A2828] dark:text-[#DFB6AE]"
                                        >
                                          <Pill className="h-3 w-3" />
                                          <span>{isAr ? 'عرض الروشتة المرتبطة' : 'View Linked Rx'}</span>
                                        </button>
                                      )}

                                    {linkedDocs.map((doc) => (
                                      <button
                                        key={doc.id}
                                        type="button"
                                        onClick={() => onPreviewDocument(doc, currentPatient)}
                                        className="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-stone-700 dark:bg-stone-800 dark:text-[#DFB6AE]"
                                      >
                                        <FileText className="h-3 w-3" />
                                        <span>{doc.title}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 1.5 Hand-Drawn Clinical Sketches & Diagrams */}
          {permissions.canViewMedicalHistory && (
            <section
              id="record-sketches"
              className="scroll-mt-20 space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                <div>
                  <h4 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
                    <PenTool className="h-5 w-5 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                    <span>
                      {isAr
                        ? `الرسومات التوضيحية للطبيب (${patientSketches.length})`
                        : `Clinical Sketches & Diagrams (${patientSketches.length})`}
                    </span>
                  </h4>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {isAr
                      ? 'يمكن للطبيب الرسم باليد لتوضيح الحالة وحفظها مباشرة داخل ملف المريضة'
                      : 'Draw freehand medical illustrations and save them directly in the patient record'}
                  </p>
                </div>
                {permissions.canEditMedicalHistory && (
                  <button
                    type="button"
                    onClick={() => setShowSketchPad((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                  >
                    <PenTool className="h-4 w-4" />
                    <span>
                      {showSketchPad
                        ? isAr
                          ? 'إخفاء لوحة الرسم'
                          : 'Close Pad'
                        : isAr
                        ? 'إضافة رسم توضيحي باليد'
                        : 'Draw New Sketch'}
                    </span>
                  </button>
                )}
              </div>

              {showSketchPad && permissions.canEditMedicalHistory && (
                <ClinicalSketchPad
                  lang={lang}
                  onSave={handleSaveSketch}
                  onCancel={() => setShowSketchPad(false)}
                />
              )}

              {patientSketches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/50 p-8 text-center dark:border-stone-700 dark:bg-stone-800/30">
                  <PenTool className="mx-auto h-7 w-7 text-stone-300 dark:text-stone-600" />
                  <p className="mt-2 text-xs font-semibold text-stone-600 dark:text-stone-400">
                    {isAr
                      ? 'لا توجد رسومات توضيحية محفوظة لهذه المريضة بعد'
                      : 'No saved clinical sketches yet'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {patientSketches.map((sk) => (
                    <div
                      key={sk.id}
                      className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50/60 dark:border-stone-700 dark:bg-stone-800/40"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewSketch(sk)}
                        className="block w-full bg-white p-2 hover:opacity-95"
                      >
                        <img
                          src={sk.imageDataUrl}
                          alt={sk.title}
                          className="h-36 w-full object-contain"
                        />
                      </button>
                      <div className="flex items-start justify-between gap-2 border-t border-stone-200 p-3 dark:border-stone-700">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                            {sk.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                            {sk.date}
                          </p>
                          {sk.notes && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-stone-600 dark:text-stone-300">
                              {sk.notes}
                            </p>
                          )}
                        </div>
                        {permissions.canEditMedicalHistory && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSketch(sk.id)}
                            title={isAr ? 'حذف الرسمة' : 'Delete sketch'}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 2. PDF Archive Section (Always Stacked) */}
          <section
            id="record-documents"
            className="scroll-mt-20 space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
              <h4 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
                <FileText className="h-5 w-5 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                <span>
                  {isAr
                    ? `أرشيف الملفات والـ PDF (${clinicService.getPatientDocuments(currentPatient.id).length})`
                    : `PDF & Document Archive (${clinicService.getPatientDocuments(currentPatient.id).length})`}
                </span>
              </h4>
              {permissions.canUploadArchive && (
                <button
                  type="button"
                  onClick={() => setShowUploadForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                >
                  <FileUp className="h-4 w-4" />
                  <span>
                    {showUploadForm
                      ? isAr
                        ? 'إخفاء النموذج'
                        : 'Close Upload'
                      : isAr
                      ? 'رفع ملف / PDF جديد'
                      : 'Upload PDF / File'}
                  </span>
                </button>
              )}
            </div>
            <div className="space-y-4">
              {showUploadForm && permissions.canUploadArchive && (
                <form
                  onSubmit={handleUploadDocument}
                  className="rounded-xl border border-[#C7A9A4] bg-white p-5 space-y-4 dark:border-[#7B5656] dark:bg-stone-900"
                >
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    {isAr ? `إضافة مستند لـ ${currentPatient.fullName}` : 'Upload Document'}
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder={isAr ? 'عنوان المستند *' : 'Document title *'}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value as DocumentCategory)}
                      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      {DOCUMENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-stone-600 dark:text-stone-300 file:ml-3 file:rounded-lg file:border-0 file:bg-[#FAF1EF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#6E4E4E]"
                  />
                  <textarea
                    rows={2}
                    value={docSummary}
                    onChange={(e) => setDocSummary(e.target.value)}
                    placeholder={isAr ? 'ملخص أو ملاحظات...' : 'Summary note...'}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowUploadForm(false)}
                      className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-300"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                    >
                      {isAr ? 'حفظ وأرشفة الملف' : 'Save & Archive'}
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    categoryFilter === 'all'
                      ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                      : 'border-stone-200 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'
                  }`}
                >
                  {isAr ? 'الكل' : 'All'}
                </button>
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      categoryFilter === cat
                        ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                        : 'border-stone-200 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
                {documents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-stone-500">
                    {isAr ? 'لا توجد ملفات مؤرشفة.' : 'No archived documents.'}
                  </div>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-[#6E4E4E] dark:border-stone-700 dark:bg-stone-800 dark:text-[#DFB6AE]">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {doc.title}
                          </h5>
                          <p className="mt-0.5 text-xs text-stone-500 tabular-nums dark:text-stone-400">
                            {doc.category} · {doc.uploadDate} · {doc.fileName} ({doc.fileSize})
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                            {doc.summaryNote}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onPreviewDocument(doc, currentPatient)}
                        className="inline-flex items-center gap-1.5 self-start rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-stone-700 dark:bg-stone-800 dark:text-[#DFB6AE] shrink-0 sm:self-center whitespace-nowrap"
                      >
                        <Eye className="h-4 w-4" />
                        <span>{isAr ? 'معاينة الملف' : 'Preview'}</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* 3. Saved Prescriptions Section (Always Stacked) */}
          {(permissions.canViewMedicalHistory || permissions.canBuildPrescriptions) && (
            <section
              id="record-prescriptions"
              className="scroll-mt-20 space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                <h4 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
                  <Pill className="h-5 w-5 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                  <span>
                    {isAr
                      ? `الروشتات المسجلة (${patientPrescriptions.length})`
                      : `Saved Prescriptions (${patientPrescriptions.length})`}
                  </span>
                </h4>
              </div>
              {patientPrescriptions.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-stone-900">
                  <Pill className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                  <p className="mt-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'لا توجد روشتات محفوظة لهذه المريضة بعد' : 'No saved prescriptions yet'}
                  </p>
                </div>
              ) : (
                patientPrescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                      <div>
                        <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          {rx.diagnosis || 'روشتة طبية'}
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500 tabular-nums dark:text-stone-400">
                          {rx.date} · {isAr ? CLINICS[rx.clinicId].shortName : CLINIC_SHORT_EN[rx.clinicId]} ·{' '}
                          {rx.id}
                        </p>
                      </div>
                      {permissions.canBuildPrescriptions && onOpenSavedPrescription && (
                        <button
                          type="button"
                          onClick={() => onOpenSavedPrescription(rx.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#6E4E4E] hover:bg-[#FAF1EF] dark:border-stone-700 dark:bg-stone-800 dark:text-[#DFB6AE] whitespace-nowrap"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>{isAr ? 'فتح وطباعة الروشتة' : 'Open & Print Rx'}</span>
                        </button>
                      )}
                    </div>

                    {rx.items.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <p className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
                          {isAr ? 'الأدوية:' : 'Medications:'}
                        </p>
                        {rx.items.map((item) => (
                          <p
                            key={item.id}
                            className="text-xs text-stone-800 dark:text-stone-200"
                          >
                            <span className="font-bold" dir="ltr">
                              {item.medicationName}
                            </span>{' '}
                            — {item.dosage} · {item.frequency} · {item.duration}
                          </p>
                        ))}
                      </div>
                    )}

                    {rx.labTests && rx.labTests.length > 0 && (
                      <div className="mt-3 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                        <p className="flex items-center gap-1 text-[11px] font-bold text-[#B47971]">
                          <FlaskConical className="h-3.5 w-3.5" />
                          <span>{isAr ? 'التحاليل والأشعة المطلوبة:' : 'Requested Labs:'}</span>
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-stone-700 dark:text-stone-300">
                          {rx.labTests.map((l) => (
                            <li key={l.id}>
                              • {l.testName}
                              {l.notes ? ` (${l.notes})` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {rx.instructions && (
                      <p className="mt-3 text-xs text-stone-600 dark:text-stone-400">
                        {rx.instructions}
                      </p>
                    )}
                  </div>
                ))
              )}
            </section>
          )}

          {/* 4. Husband Profile & Linked Male Fertility Record (Always Stacked) */}
          <section
            id="record-husband"
            className="scroll-mt-20 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5 dark:border-stone-800 dark:bg-stone-900"
          >
              <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center dark:border-stone-800">
                <div>
                  <h4 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
                    <HeartHandshake className="h-5 w-5 text-[#6E4E4E] dark:text-[#DFB6AE]" />
                    <span>
                      {isAr
                        ? 'بيانات الزوج والملف المرتبط لمتابعة الإنجاب'
                        : 'Husband Profile & Linked Fertility File'}
                    </span>
                  </h4>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {isAr
                      ? `مرتبط بملف الزوجة: ${currentPatient.fullName} (${currentPatient.fileNumber})`
                      : `Linked to wife file: ${currentPatient.fileNumber}`}
                  </p>
                </div>

                {!editingHusband && (
                  <button
                    type="button"
                    onClick={() => openHusbandEditor(currentPatient.husband)}
                    className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#6E4E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E] whitespace-nowrap"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>
                      {currentPatient.husband
                        ? isAr
                          ? 'تعديل بيانات الزوج / ملف الإنجاب'
                          : 'Edit Husband Info'
                        : isAr
                        ? 'إضافة بيانات الزوج وربط ملف'
                        : 'Add Husband Profile'}
                    </span>
                  </button>
                )}
              </div>

              {editingHusband ? (
                <form
                  onSubmit={(e) => handleSaveHusband(e, false)}
                  className="space-y-4 rounded-xl border border-[#C7A9A4] bg-stone-50/70 p-4 sm:p-5 dark:border-[#7B5656] dark:bg-stone-800/40"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                        {isAr ? 'اسم الزوج بالكامل *' : 'Husband Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={hName}
                        onChange={(e) => setHName(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                        {isAr ? 'سن الزوج' : 'Age'}
                      </label>
                      <input
                        type="number"
                        min={18}
                        max={90}
                        value={hAge}
                        onChange={(e) => setHAge(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                        {isAr ? 'رقم هاتف الزوج' : 'Phone'}
                      </label>
                      <input
                        type="tel"
                        value={hPhone}
                        onChange={(e) => setHPhone(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                        <input
                          type="checkbox"
                          checked={hSmoker}
                          onChange={(e) => setHSmoker(e.target.checked)}
                          className="h-4 w-4 rounded text-[#6E4E4E]"
                        />
                        <span>{isAr ? 'الزوج مدخن' : 'Smoker'}</span>
                      </label>
                      {hSmoker && (
                        <input
                          type="text"
                          value={hSmokingDetails}
                          onChange={(e) => setHSmokingDetails(e.target.value)}
                          placeholder={isAr ? 'مثال: 10 سجائر يومياً / فيب...' : 'Smoking details...'}
                          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                      )}
                    </div>

                    <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                        <input
                          type="checkbox"
                          checked={hHealthIssues}
                          onChange={(e) => setHHealthIssues(e.target.checked)}
                          className="h-4 w-4 rounded text-[#6E4E4E]"
                        />
                        <span>{isAr ? 'توجد مشاكل صحية / أمراض مزمنة' : 'Has Health Issues'}</span>
                      </label>
                      {hHealthIssues && (
                        <input
                          type="text"
                          value={hHealthDetails}
                          onChange={(e) => setHHealthDetails(e.target.value)}
                          placeholder={isAr ? 'مثال: دوالي خصية، ضغط، سكر...' : 'Health details...'}
                          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border border-[#D4B7B2] bg-[#FAF1EF]/70 p-3.5 dark:border-[#7B5656] dark:bg-[#3A2828]/40">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                      <input
                        type="checkbox"
                        checked={hReproIssues}
                        onChange={(e) => setHReproIssues(e.target.checked)}
                        className="h-4 w-4 rounded text-[#6E4E4E]"
                      />
                      <span>
                        {isAr
                          ? 'فتح ملف مرتبط للزوج لمتابعة مشاكل الإنجاب والخصوبة'
                          : 'Open Linked Fertility File for Husband'}
                      </span>
                    </label>
                    {hReproIssues && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={hFertilityDiag}
                          onChange={(e) => setHFertilityDiag(e.target.value)}
                          placeholder={
                            isAr ? 'التشخيص المبدئي للخصوبة...' : 'Fertility diagnosis...'
                          }
                          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                        <input
                          type="text"
                          value={hFertilityNotes}
                          onChange={(e) => setHFertilityNotes(e.target.value)}
                          placeholder={
                            isAr ? 'ملاحظات خطة المتابعة...' : 'Fertility follow-up notes...'
                          }
                          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingHusband(false)}
                      className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                    >
                      {isAr ? 'حفظ بيانات الزوج' : 'Save Husband Info'}
                    </button>
                  </div>
                </form>
              ) : !currentPatient.husband ? (
                <div className="py-8 text-center">
                  <HeartHandshake className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                  <p className="mt-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
                    {isAr
                      ? 'لم يتم تسجيل بيانات الزوج لهذه المريضة بعد'
                      : 'No husband information recorded yet'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openHusbandEditor(undefined)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#C7A9A4] bg-[#FAF1EF] px-4 py-2 text-xs font-bold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:border-[#7B5656] dark:bg-[#3A2828] dark:text-[#DFB6AE]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {isAr ? 'إضافة بيانات الزوج / فتح ملف خصوبة مرتبط' : 'Add Husband & Link File'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <span className="text-stone-500 dark:text-stone-400">
                        {isAr ? 'اسم الزوج والسن' : 'Husband Name & Age'}
                      </span>
                      <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
                        {currentPatient.husband.fullName}
                      </p>
                      <p className="mt-0.5 text-stone-600 tabular-nums dark:text-stone-400">
                        {currentPatient.husband.age
                          ? isAr
                            ? `${currentPatient.husband.age} سنة`
                            : `${currentPatient.husband.age} yrs`
                          : '-'}
                        {currentPatient.husband.phone ? ` · ${currentPatient.husband.phone}` : ''}
                      </p>
                    </div>

                    <div>
                      <span className="text-stone-500 dark:text-stone-400">
                        {isAr ? 'التدخين' : 'Smoking'}
                      </span>
                      <p
                        className={`mt-1 font-bold ${
                          currentPatient.husband.isSmoker
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {currentPatient.husband.isSmoker
                          ? isAr
                            ? 'مدخن'
                            : 'Smoker'
                          : isAr
                          ? 'غير مدخن'
                          : 'Non-smoker'}
                      </p>
                      {currentPatient.husband.smokingDetails && (
                        <p className="mt-0.5 text-stone-600 dark:text-stone-400">
                          {currentPatient.husband.smokingDetails}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="text-stone-500 dark:text-stone-400">
                        {isAr ? 'المشاكل الصحية' : 'Health Issues'}
                      </span>
                      <p className="mt-1 font-semibold text-stone-900 dark:text-stone-100">
                        {currentPatient.husband.hasHealthIssues
                          ? currentPatient.husband.healthIssuesDetails ||
                            (isAr ? 'توجد مشاكل صحية' : 'Yes')
                          : isAr
                          ? 'لا توجد مشاكل صحية مسجلة'
                          : 'None'}
                      </p>
                    </div>

                    <div>
                      <span className="text-stone-500 dark:text-stone-400">
                        {isAr ? 'ملف متابعة الإنجاب المرتبط' : 'Linked Fertility File'}
                      </span>
                      {currentPatient.husband.linkedFertilityFileNumber ? (
                        <>
                          <p className="mt-1 font-mono text-sm font-bold text-[#6E4E4E] tabular-nums dark:text-[#DFB6AE]">
                            {currentPatient.husband.linkedFertilityFileNumber}
                          </p>
                          <p className="mt-0.5 text-stone-600 dark:text-stone-400">
                            {currentPatient.husband.fertilityDiagnosis ||
                              (isAr ? 'ملف متابعة نشط' : 'Active file')}
                          </p>
                        </>
                      ) : (
                        <div className="mt-1">
                          <p className="text-stone-600 dark:text-stone-400">
                            {isAr ? 'غير مفعل' : 'Not opened'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              clinicService.updatePatientHusband(
                                currentPatient.id,
                                {
                                  ...currentPatient.husband!,
                                  hasReproductiveIssues: true,
                                },
                                true
                              );
                              onDataChanged();
                              showToast(
                                isAr
                                  ? 'تم فتح ملف خصوبة للزوج وربطه بملف زوجته.'
                                  : 'Linked fertility file opened.'
                              );
                            }}
                            className="mt-1 text-[11px] font-bold text-[#6E4E4E] underline dark:text-[#DFB6AE]"
                          >
                            {isAr ? '+ فتح ملف خصوبة مرتبط الآن' : '+ Open Linked File'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Linked Fertility Visits Section */}
                  {currentPatient.husband.linkedFertilityFileNumber && (
                    <div className="border-t border-stone-100 pt-4 space-y-3 dark:border-stone-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {isAr
                              ? `زيارات وتحاليل الخصوبة للزوج (${currentPatient.husband.linkedFertilityFileNumber})`
                              : `Husband Fertility Visits (${currentPatient.husband.linkedFertilityFileNumber})`}
                          </h5>
                          {currentPatient.husband.fertilityNotes && (
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              {currentPatient.husband.fertilityNotes}
                            </p>
                          )}
                        </div>
                        {permissions.canEditMedicalHistory && (
                          <button
                            type="button"
                            onClick={() => setShowHusbandVisitForm((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7A9A4] bg-[#FAF1EF] px-3 py-1.5 text-xs font-bold text-[#6E4E4E] hover:bg-[#F2E2DF] dark:border-[#7B5656] dark:bg-[#3A2828] dark:text-[#DFB6AE]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>
                              {showHusbandVisitForm
                                ? isAr
                                  ? 'إلغاء'
                                  : 'Cancel'
                                : isAr
                                ? 'تسجيل متابعة / تحليل سائل منوي'
                                : 'Log Fertility Visit'}
                            </span>
                          </button>
                        )}
                      </div>

                      {showHusbandVisitForm && (
                        <form
                          onSubmit={handleAddHusbandVisit}
                          className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800/70"
                        >
                          <input
                            type="text"
                            value={hvSemen}
                            onChange={(e) => setHvSemen(e.target.value)}
                            placeholder={
                              isAr
                                ? 'ملخص تحليل السائل المنوي (التركيز / الحركة / التشوهات)...'
                                : 'Semen analysis summary...'
                            }
                            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                          />
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              required
                              value={hvDiag}
                              onChange={(e) => setHvDiag(e.target.value)}
                              placeholder={isAr ? 'التشخيص *' : 'Diagnosis *'}
                              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                            <input
                              type="text"
                              value={hvPlan}
                              onChange={(e) => setHvPlan(e.target.value)}
                              placeholder={isAr ? 'خطة العلاج...' : 'Treatment plan...'}
                              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                            >
                              {isAr ? 'حفظ المتابعة' : 'Save Visit'}
                            </button>
                          </div>
                        </form>
                      )}

                      {(currentPatient.husband.fertilityVisits || []).length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {isAr
                            ? 'لا توجد زيارات مسجلة في ملف الزوج المرتبط حتى الآن.'
                            : 'No fertility visits recorded yet.'}
                        </p>
                      ) : (
                        <div className="divide-y divide-stone-100 rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-700">
                          {(currentPatient.husband.fertilityVisits || []).map((hv) => (
                            <div key={hv.id} className="p-3.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-stone-900 dark:text-stone-100">
                                  {hv.diagnosis}
                                </span>
                                <span className="font-mono text-stone-500 tabular-nums dark:text-stone-400">
                                  {hv.date}
                                </span>
                              </div>
                              {hv.semenAnalysisSummary && (
                                <p className="mt-1 font-medium text-[#6E4E4E] dark:text-[#DFB6AE]">
                                  {hv.semenAnalysisSummary}
                                </p>
                              )}
                              <p className="mt-1 text-stone-600 dark:text-stone-300">
                                {hv.treatmentPlan}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
          </section>
        </div>
      )}

      {/* Clinical Sketch Preview Modal */}
      {previewSketch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewSketch(null)}
        >
          <div
            className="w-full max-w-3xl rounded-xl border border-stone-200 bg-white p-5 shadow-xl dark:border-stone-800 dark:bg-stone-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  {previewSketch.title}
                </h3>
                <p className="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                  {previewSketch.date} · {previewSketch.createdBy}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSketch(null)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-700">
              <img
                src={previewSketch.imageDataUrl}
                alt={previewSketch.title}
                className="mx-auto max-h-[65vh] w-full object-contain"
              />
            </div>
            {previewSketch.notes && (
              <p className="mt-3 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                {previewSketch.notes}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Create New Patient Modal (Includes Marital Date, Prior Deliveries, Surgeries, and Husband Info) */}
      {showNewPatientModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-8 w-full max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
              <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                {isAr ? 'فتح ملف مريضة جديدة' : 'Create New Patient File'}
              </h3>
              <button
                type="button"
                onClick={() => setShowNewPatientModal(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePatient} className="mt-4 space-y-4">
              {/* Core Identity */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'الاسم بالكامل *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={npName}
                    onChange={(e) => setNpName(e.target.value)}
                    placeholder={isAr ? 'الاسم الثلاثي...' : 'Full name...'}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'رقم الهاتف *' : 'Phone *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={npPhone}
                    onChange={(e) => setNpPhone(e.target.value)}
                    placeholder="010xxxxxxxx"
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'السن' : 'Age'}
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={75}
                    value={npAge}
                    onChange={(e) => setNpAge(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {isAr ? 'فصيلة الدم' : 'Blood Type'}
                  </label>
                  <select
                    value={npBlood}
                    onChange={(e) => setNpBlood(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Marriage Date, Prior Deliveries, and Previous Surgeries */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/70">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={npIsMarried}
                      onChange={(e) => setNpIsMarried(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'متزوجة' : 'Married'}</span>
                  </label>
                  {npIsMarried && (
                    <div>
                      <label className="block text-[11px] text-stone-600 dark:text-stone-400">
                        {isAr ? 'تاريخ الزواج' : 'Marriage Date'}
                      </label>
                      <input
                        type="date"
                        value={npMarriageDate}
                        onChange={(e) => setNpMarriageDate(e.target.value)}
                        className="mt-1 w-full rounded border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/70">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={npHasGivenBirth}
                      onChange={(e) => setNpHasGivenBirth(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'خلفت قبل كده؟' : 'Given Birth Before?'}</span>
                  </label>
                  {npHasGivenBirth ? (
                    <div>
                      <label className="block text-[11px] text-stone-600 dark:text-stone-400">
                        {isAr ? 'عدد الولادات السابقة' : 'Number of Deliveries'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={npDeliveriesCount}
                        onChange={(e) => setNpDeliveriesCount(e.target.value)}
                        className="mt-1 w-full rounded border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                      />
                    </div>
                  ) : (
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {isAr ? 'لم يسبق لها الولادة' : 'No prior deliveries'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/70">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={npHasSurgeries}
                      onChange={(e) => setNpHasSurgeries(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'هل في أي عمليات سابقة؟' : 'Previous Surgeries?'}</span>
                  </label>
                  {npHasSurgeries && (
                    <input
                      type="text"
                      value={npSurgeriesDetails}
                      onChange={(e) => setNpSurgeriesDetails(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: ولادة قيصرية، منظار، استئصال كيس...'
                          : 'e.g., C-section, laparoscopy...'
                      }
                      className="w-full rounded border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-800/70">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={npPregnant}
                      onChange={(e) => setNpPregnant(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>{isAr ? 'حامل حالياً' : 'Currently Pregnant'}</span>
                  </label>
                  {npPregnant && (
                    <input
                      type="number"
                      min={4}
                      max={42}
                      value={npWeek}
                      onChange={(e) => setNpWeek(e.target.value)}
                      placeholder={isAr ? 'الأسبوع' : 'Week'}
                      className="w-24 rounded border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={npChronic}
                  onChange={(e) => setNpChronic(e.target.value)}
                  placeholder={isAr ? 'أمراض مزمنة (مفصولة بفاصلة)' : 'Chronic conditions'}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
                <input
                  type="text"
                  value={npAllergies}
                  onChange={(e) => setNpAllergies(e.target.value)}
                  placeholder={isAr ? 'حساسية أدوية (إن وجدت)' : 'Drug allergies'}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                />
              </div>

              {/* Optional Husband Section during New Patient Intake */}
              {npIsMarried && (
                <div className="rounded-lg border border-[#D4B7B2] bg-[#FAF1EF]/60 p-3.5 space-y-3 dark:border-[#7B5656] dark:bg-[#3A2828]/30">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                    <input
                      type="checkbox"
                      checked={npIncludeHusband}
                      onChange={(e) => setNpIncludeHusband(e.target.checked)}
                      className="h-4 w-4 rounded text-[#6E4E4E]"
                    />
                    <span>
                      {isAr
                        ? 'إضافة بيانات الزوج (الاسم، السن، التدخين، أو فتح ملف خصوبة مرتبط)'
                        : 'Add Husband Info & Optional Linked Fertility File'}
                    </span>
                  </label>

                  {npIncludeHusband && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <input
                          type="text"
                          value={npHusbandName}
                          onChange={(e) => setNpHusbandName(e.target.value)}
                          placeholder={isAr ? 'اسم الزوج' : 'Husband name'}
                          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                        <input
                          type="number"
                          value={npHusbandAge}
                          onChange={(e) => setNpHusbandAge(e.target.value)}
                          placeholder={isAr ? 'سن الزوج' : 'Husband age'}
                          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                        <input
                          type="tel"
                          value={npHusbandPhone}
                          onChange={(e) => setNpHusbandPhone(e.target.value)}
                          placeholder={isAr ? 'هاتف الزوج' : 'Husband phone'}
                          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs tabular-nums dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-stone-800 dark:text-stone-200">
                          <input
                            type="checkbox"
                            checked={npHusbandSmoker}
                            onChange={(e) => setNpHusbandSmoker(e.target.checked)}
                            className="h-4 w-4 rounded text-[#6E4E4E]"
                          />
                          <span>{isAr ? 'الزوج مدخن' : 'Smoker'}</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-stone-800 dark:text-stone-200">
                          <input
                            type="checkbox"
                            checked={npHusbandHealthIssues}
                            onChange={(e) => setNpHusbandHealthIssues(e.target.checked)}
                            className="h-4 w-4 rounded text-[#6E4E4E]"
                          />
                          <span>{isAr ? 'لديه مشاكل صحية' : 'Health issues'}</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 font-bold text-[#6E4E4E] dark:text-[#DFB6AE]">
                          <input
                            type="checkbox"
                            checked={npHusbandReproIssues}
                            onChange={(e) => setNpHusbandReproIssues(e.target.checked)}
                            className="h-4 w-4 rounded text-[#6E4E4E]"
                          />
                          <span>
                            {isAr ? 'فتح ملف مرتبط لمشاكل الإنجاب للزوج' : 'Open Linked Fertility File'}
                          </span>
                        </label>
                      </div>

                      {npHusbandHealthIssues && (
                        <input
                          type="text"
                          value={npHusbandHealthDetails}
                          onChange={(e) => setNpHusbandHealthDetails(e.target.value)}
                          placeholder={isAr ? 'تفاصيل المشاكل الصحية للزوج...' : 'Husband health details...'}
                          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPatientModal(false)}
                  className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-300"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#6E4E4E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5A3E3E]"
                >
                  {isAr ? 'إنشاء الملف وحفظ البيانات' : 'Create Patient File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
