import {
  DEFAULT_CAPACITY_CONFIG,
  DEFAULT_PERMISSIONS,
  INITIAL_DOCUMENTS,
  INITIAL_PATIENTS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_QUEUE,
  INITIAL_VISITS,
  TODAY_ISO,
} from '../data/mockData';
import {
  CLINICS,
  ClinicCapacityMap,
  ClinicId,
  ClinicalSketch,
  DocumentCategory,
  HusbandFertilityVisit,
  HusbandProfile,
  MedicalVisitRecord,
  Patient,
  PatientDocument,
  PermissionsMatrix,
  Prescription,
  QueueEntry,
  QueueStatus,
  RolePermissions,
  SelfBookingPayload,
  StaffRole,
  VisitType,
} from '../types/clinic';

interface ClinicDatabaseSnapshot {
  patients: Patient[];
  documents: PatientDocument[];
  visits: MedicalVisitRecord[];
  queue: QueueEntry[];
  prescriptions: Prescription[];
  sketches: ClinicalSketch[];
  permissions: PermissionsMatrix;
  capacity: ClinicCapacityMap;
}

export interface ClinicDayCapacityStatus {
  limit: number;
  bookedCount: number;
  remaining: number;
  isFull: boolean;
  manualClosed: boolean;
  isClosed: boolean;
}

export interface VisitClassificationResult {
  visitType: VisitType;
  isAutoConsultation: boolean;
  lastExamDate?: string;
  daysSinceLastExam?: number;
}

const STORAGE_KEY = 'obgyn_clinic_bahaa_v5';
const LEGACY_STORAGE_KEYS = [
  'obgyn_clinic_bahaa_v1',
  'obgyn_clinic_bahaa_v2',
  'obgyn_clinic_bahaa_v3',
  'obgyn_clinic_bahaa_v4',
];

export interface IClinicService {
  getPatients(): Patient[];
  searchPatients(query: string): Patient[];
  getPatientById(id: string): Patient | undefined;
  createPatient(data: Omit<Patient, 'id' | 'fileNumber' | 'createdAt'>): Patient;
  updatePatient(id: string, patch: Partial<Patient>): Patient | undefined;
  updatePatientHusband(
    patientId: string,
    husband: HusbandProfile,
    createLinkedFertilityFile?: boolean
  ): Patient | undefined;
  addHusbandFertilityVisit(
    patientId: string,
    visit: Omit<HusbandFertilityVisit, 'id'>
  ): Patient | undefined;

  getPatientDocuments(patientId: string): PatientDocument[];
  getAllDocuments(): PatientDocument[];
  uploadPatientDocument(payload: {
    patientId: string;
    title: string;
    category: DocumentCategory;
    fileName: string;
    fileSize: string;
    fileType: 'pdf' | 'image';
    previewDataUrl?: string;
    summaryNote: string;
    uploadedBy: string;
  }): PatientDocument;

  getPatientVisits(patientId: string): MedicalVisitRecord[];
  getAllVisits(): MedicalVisitRecord[];
  createMedicalVisit(payload: Omit<MedicalVisitRecord, 'id'>): MedicalVisitRecord;
  updateMedicalVisit(
    visitId: string,
    patch: Partial<Omit<MedicalVisitRecord, 'id' | 'patientId'>>
  ): MedicalVisitRecord | undefined;

  getPatientSketches(patientId: string): ClinicalSketch[];
  saveClinicalSketch(payload: Omit<ClinicalSketch, 'id'>): ClinicalSketch;
  deleteClinicalSketch(sketchId: string): void;

  getDayTimeSlots(
    clinicId: ClinicId,
    date: string
  ): Array<{ time: string; isBooked: boolean }>;
  getNextSlotTime(clinicId: ClinicId, date: string): string;
  formatAppointmentTime(hhmm: string | undefined, lang: 'ar' | 'en'): string;

  getQueue(clinicId?: ClinicId, date?: string): QueueEntry[];
  getAllQueue(): QueueEntry[];
  addToQueue(payload: {
    patientId: string;
    clinicId: ClinicId;
    visitType: VisitType;
    isPregnancyFollowUp: boolean;
    bookingSource: 'reception' | 'portal';
    date?: string;
    preferredTime?: string;
    notes?: string;
  }): QueueEntry;
  updateQueueStatus(queueId: string, status: QueueStatus): QueueEntry | undefined;
  removeFromQueue(queueId: string): void;

  getPrescriptions(patientId?: string): Prescription[];
  savePrescription(
    payload: Omit<Prescription, 'id'>,
    options?: { syncToTimeline?: boolean; existingId?: string }
  ): Prescription;

  getPermissions(): PermissionsMatrix;
  updateRolePermissions(role: StaffRole, patch: Partial<RolePermissions>): PermissionsMatrix;

  getCapacityConfig(): ClinicCapacityMap;
  getClinicDayCapacityStatus(clinicId: ClinicId, date: string): ClinicDayCapacityStatus;
  setClinicDefaultLimit(clinicId: ClinicId, limit: number): ClinicCapacityMap;
  setClinicDateCapacity(
    clinicId: ClinicId,
    date: string,
    limit: number,
    manualClosed?: boolean
  ): ClinicCapacityMap;

  classifyVisitType(params: {
    phone?: string;
    patientId?: string;
    requestedType: VisitType;
    targetDate?: string;
  }): VisitClassificationResult;

  submitSelfBooking(payload: SelfBookingPayload): {
    patient: Patient;
    queueEntry: QueueEntry;
    classification: VisitClassificationResult;
  };

  resetDemoData(): void;
}

class LocalClinicService implements IClinicService {
  private loadDb(): ClinicDatabaseSnapshot {
    try {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(oldKey);
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ClinicDatabaseSnapshot>;
        if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.queue)) {
          return {
            patients: parsed.patients,
            documents: parsed.documents || INITIAL_DOCUMENTS,
            visits: parsed.visits || INITIAL_VISITS,
            queue: parsed.queue,
            prescriptions: (parsed.prescriptions || INITIAL_PRESCRIPTIONS).map((rx) => ({
              ...rx,
              labTests: rx.labTests || [],
            })),
            sketches: Array.isArray(parsed.sketches) ? parsed.sketches : [],
            permissions: {
              ...DEFAULT_PERMISSIONS,
              ...(parsed.permissions || {}),
            },
            capacity: {
              clinic_1: {
                ...DEFAULT_CAPACITY_CONFIG.clinic_1,
                ...(parsed.capacity?.clinic_1 || {}),
                dateOverrides: parsed.capacity?.clinic_1?.dateOverrides || {},
              },
              clinic_2: {
                ...DEFAULT_CAPACITY_CONFIG.clinic_2,
                ...(parsed.capacity?.clinic_2 || {}),
                dateOverrides: parsed.capacity?.clinic_2?.dateOverrides || {},
              },
            },
          };
        }
      }
    } catch {
      // Fall back to empty seed
    }
    const seed: ClinicDatabaseSnapshot = {
      patients: INITIAL_PATIENTS,
      documents: INITIAL_DOCUMENTS,
      visits: INITIAL_VISITS,
      queue: INITIAL_QUEUE,
      prescriptions: INITIAL_PRESCRIPTIONS,
      sketches: [],
      permissions: DEFAULT_PERMISSIONS,
      capacity: DEFAULT_CAPACITY_CONFIG,
    };
    this.saveDb(seed);
    return seed;
  }

  private saveDb(snapshot: ClinicDatabaseSnapshot): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      throw new Error(
        'تعذر حفظ البيانات لأن مساحة التخزين في المتصفح ممتلئة. يرجى حذف بعض الملفات أو الرسومات الكبيرة القديمة ثم المحاولة مرة أخرى.'
      );
    }
  }

  getPatients(): Patient[] {
    return this.loadDb().patients;
  }

  searchPatients(query: string): Patient[] {
    const q = query.trim().toLowerCase();
    const patients = this.loadDb().patients;
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.fileNumber.toLowerCase().includes(q) ||
        p.phone.includes(q)
    );
  }

  getPatientById(id: string): Patient | undefined {
    return this.loadDb().patients.find((p) => p.id === id);
  }

  createPatient(data: Omit<Patient, 'id' | 'fileNumber' | 'createdAt'>): Patient {
    const db = this.loadDb();
    const nextNumber = 101 + db.patients.length;
    const newPatient: Patient = {
      ...data,
      id: `p-${Date.now()}`,
      fileNumber: `OB-2026-${nextNumber}`,
      createdAt: TODAY_ISO,
    };
    db.patients = [newPatient, ...db.patients];
    this.saveDb(db);
    return newPatient;
  }

  updatePatient(id: string, patch: Partial<Patient>): Patient | undefined {
    const db = this.loadDb();
    const idx = db.patients.findIndex((p) => p.id === id);
    if (idx === -1) return undefined;
    db.patients[idx] = { ...db.patients[idx], ...patch };
    this.saveDb(db);
    return db.patients[idx];
  }

  updatePatientHusband(
    patientId: string,
    husband: HusbandProfile,
    createLinkedFertilityFile?: boolean
  ): Patient | undefined {
    const db = this.loadDb();
    const idx = db.patients.findIndex((p) => p.id === patientId);
    if (idx === -1) return undefined;

    const existingHusband = db.patients[idx].husband;
    const shouldHaveFile = Boolean(
      createLinkedFertilityFile ||
        husband.hasReproductiveIssues ||
        existingHusband?.linkedFertilityFileNumber
    );
    const suffix = db.patients[idx].fileNumber.split('-').pop() || String(101 + idx);
    const linkedFertilityFileNumber = shouldHaveFile
      ? husband.linkedFertilityFileNumber ||
        existingHusband?.linkedFertilityFileNumber ||
        `HS-2026-${suffix}`
      : undefined;

    db.patients[idx] = {
      ...db.patients[idx],
      isMarried: true,
      husband: {
        ...existingHusband,
        ...husband,
        linkedFertilityFileNumber,
        fertilityVisits:
          husband.fertilityVisits ?? existingHusband?.fertilityVisits ?? [],
      },
    };
    this.saveDb(db);
    return db.patients[idx];
  }

  addHusbandFertilityVisit(
    patientId: string,
    visit: Omit<HusbandFertilityVisit, 'id'>
  ): Patient | undefined {
    const db = this.loadDb();
    const idx = db.patients.findIndex((p) => p.id === patientId);
    if (idx === -1 || !db.patients[idx].husband) return undefined;

    const existingHusband = db.patients[idx].husband!;
    const suffix = db.patients[idx].fileNumber.split('-').pop() || String(101 + idx);
    const newVisit: HusbandFertilityVisit = {
      ...visit,
      id: `hv-${Date.now()}`,
    };
    db.patients[idx] = {
      ...db.patients[idx],
      husband: {
        ...existingHusband,
        hasReproductiveIssues: true,
        linkedFertilityFileNumber:
          existingHusband.linkedFertilityFileNumber || `HS-2026-${suffix}`,
        fertilityVisits: [newVisit, ...(existingHusband.fertilityVisits || [])],
      },
    };
    this.saveDb(db);
    return db.patients[idx];
  }

  getPatientDocuments(patientId: string): PatientDocument[] {
    return this.loadDb()
      .documents.filter((d) => d.patientId === patientId)
      .sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
  }

  getAllDocuments(): PatientDocument[] {
    return this.loadDb().documents;
  }

  uploadPatientDocument(payload: {
    patientId: string;
    title: string;
    category: DocumentCategory;
    fileName: string;
    fileSize: string;
    fileType: 'pdf' | 'image';
    previewDataUrl?: string;
    summaryNote: string;
    uploadedBy: string;
  }): PatientDocument {
    const db = this.loadDb();
    const doc: PatientDocument = {
      id: `doc-${Date.now()}`,
      patientId: payload.patientId,
      title: payload.title,
      category: payload.category,
      uploadDate: TODAY_ISO,
      fileName: payload.fileName,
      fileSize: payload.fileSize,
      fileType: payload.fileType,
      previewDataUrl: payload.previewDataUrl,
      summaryNote: payload.summaryNote,
      uploadedBy: payload.uploadedBy,
    };
    db.documents = [doc, ...db.documents];
    this.saveDb(db);
    return doc;
  }

  getPatientVisits(patientId: string): MedicalVisitRecord[] {
    return this.loadDb()
      .visits.filter((v) => v.patientId === patientId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  getAllVisits(): MedicalVisitRecord[] {
    return this.loadDb().visits;
  }

  private validateVisitSketch(sketchDataUrl?: string): string | undefined {
    if (!sketchDataUrl) return undefined;
    const clean = sketchDataUrl.trim();
    if (!clean) return undefined;
    if (!clean.startsWith('data:image/png;base64,')) {
      throw new Error('صيغة الرسم التوضيحي غير مدعومة. يرجى الرسم من اللوحة مباشرة.');
    }
    if (clean.length > 2_500_000) {
      throw new Error('حجم الرسم التوضيحي كبير جداً. يرجى مسح جزء منه ثم المحاولة مجدداً.');
    }
    return clean;
  }

  createMedicalVisit(payload: Omit<MedicalVisitRecord, 'id'>): MedicalVisitRecord {
    const db = this.loadDb();
    const visit: MedicalVisitRecord = {
      ...payload,
      sketchDataUrl: this.validateVisitSketch(payload.sketchDataUrl),
      id: `v-${Date.now()}`,
    };
    db.visits = [visit, ...db.visits];
    const pIdx = db.patients.findIndex((p) => p.id === payload.patientId);
    if (pIdx !== -1) {
      db.patients[pIdx] = {
        ...db.patients[pIdx],
        lastVisitDate: payload.date,
        currentPregnancyWeek: payload.pregnancyWeek ?? db.patients[pIdx].currentPregnancyWeek,
      };
    }
    this.saveDb(db);
    return visit;
  }

  updateMedicalVisit(
    visitId: string,
    patch: Partial<Omit<MedicalVisitRecord, 'id' | 'patientId'>>
  ): MedicalVisitRecord | undefined {
    const db = this.loadDb();
    const idx = db.visits.findIndex((v) => v.id === visitId);
    if (idx === -1) return undefined;
    const prev = db.visits[idx];
    const nextSketchDataUrl =
      patch.sketchDataUrl !== undefined
        ? this.validateVisitSketch(patch.sketchDataUrl)
        : prev.sketchDataUrl;
    const updated: MedicalVisitRecord = {
      ...prev,
      ...patch,
      sketchDataUrl: nextSketchDataUrl,
      isPregnancyFollowUp:
        patch.visitType !== undefined
          ? patch.visitType === 'متابعة حمل' || Boolean(patch.isPregnancyFollowUp)
          : patch.isPregnancyFollowUp ?? prev.isPregnancyFollowUp,
      vitals: patch.vitals ? { ...prev.vitals, ...patch.vitals } : prev.vitals,
    };
    db.visits[idx] = updated;

    // Keep patient's latest pregnancy week synced when updated
    const pIdx = db.patients.findIndex((p) => p.id === prev.patientId);
    if (pIdx !== -1 && updated.pregnancyWeek !== undefined) {
      db.patients[pIdx] = {
        ...db.patients[pIdx],
        currentPregnancyWeek: updated.pregnancyWeek,
      };
    }

    this.saveDb(db);
    return updated;
  }

  getPatientSketches(patientId: string): ClinicalSketch[] {
    return (this.loadDb().sketches || [])
      .filter((s) => s.patientId === patientId)
      .sort((a, b) => b.id.localeCompare(a.id));
  }

  saveClinicalSketch(payload: Omit<ClinicalSketch, 'id'>): ClinicalSketch {
    const dataUrl = payload.imageDataUrl.trim();
    if (!dataUrl.startsWith('data:image/png;base64,')) {
      throw new Error('صيغة الصورة غير مدعومة. يرجى الحفظ من لوحة الرسم مباشرة.');
    }
    if (dataUrl.length > 2_500_000) {
      throw new Error('حجم الرسمة كبير جداً. يرجى مسح جزء منها والمحاولة مجدداً.');
    }
    const db = this.loadDb();
    const sketch: ClinicalSketch = {
      ...payload,
      title: payload.title.trim() || 'رسم توضيحي طبي',
      notes: payload.notes?.trim() || undefined,
      imageDataUrl: dataUrl,
      id: `sk-${Date.now()}`,
    };
    db.sketches = [sketch, ...(db.sketches || [])];
    this.saveDb(db);
    return sketch;
  }

  deleteClinicalSketch(sketchId: string): void {
    const db = this.loadDb();
    db.sketches = (db.sketches || []).filter((s) => s.id !== sketchId);
    this.saveDb(db);
  }

  private computeSlotTimeFromCount(clinicId: ClinicId, slotIndex: number): string {
    const info = CLINICS[clinicId];
    const startTotalMinutes = info.startHour * 60 + info.startMinute;
    const totalMinutes = startTotalMinutes + Math.max(0, slotIndex) * info.slotDurationMinutes;
    const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
    const hh = Math.floor(wrapped / 60);
    const mm = wrapped % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  private normalizeTimeHHMM(value?: string): string | undefined {
    if (!value) return undefined;
    const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return undefined;
    const hh = Number(match[1]);
    const mm = Number(match[2]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return undefined;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  private getOccupiedCasesForDay(
    db: ClinicDatabaseSnapshot,
    clinicId: ClinicId,
    targetDate: string
  ): {
    activeQueueEntries: QueueEntry[];
    takenTimes: Set<string>;
    occupiedCount: number;
  } {
    const activeQueueEntries = db.queue.filter(
      (q) => q.clinicId === clinicId && q.date === targetDate && q.status !== 'cancelled'
    );
    const queuedPatientIds = new Set(activeQueueEntries.map((q) => q.patientId));
    // Also count distinct patients who were already examined / have a logged visit
    // on this clinic & date even if they weren't added via the queue list.
    const unmatchedVisitedPatientIds = new Set<string>();
    for (const v of db.visits) {
      if (v.clinicId === clinicId && v.date === targetDate && !queuedPatientIds.has(v.patientId)) {
        unmatchedVisitedPatientIds.add(v.patientId);
      }
    }
    const takenTimes = new Set<string>();
    for (const q of activeQueueEntries) {
      const normalized = this.normalizeTimeHHMM(q.appointmentTime);
      if (normalized) {
        takenTimes.add(normalized);
      }
    }
    return {
      activeQueueEntries,
      takenTimes,
      occupiedCount: activeQueueEntries.length + unmatchedVisitedPatientIds.size,
    };
  }

  getDayTimeSlots(
    clinicId: ClinicId,
    date: string
  ): Array<{ time: string; isBooked: boolean }> {
    const db = this.loadDb();
    const targetDate = date || TODAY_ISO;
    const clinicCfg = db.capacity[clinicId];
    const override = clinicCfg.dateOverrides[targetDate];
    const limit = Math.max(0, override?.limit ?? clinicCfg.defaultDailyLimit);
    const { takenTimes, occupiedCount } = this.getOccupiedCasesForDay(db, clinicId, targetDate);

    // Mark any slots matching explicit normalized appointmentTime entries
    const slots: Array<{ time: string; isBooked: boolean }> = [];
    let bookedSlotsCount = 0;
    for (let i = 0; i < limit; i += 1) {
      const time = this.computeSlotTimeFromCount(clinicId, i);
      const isExplicit = takenTimes.has(time);
      if (isExplicit) bookedSlotsCount += 1;
      slots.push({ time, isBooked: isExplicit });
    }

    // Lock the earliest remaining open slots until at least `occupiedCount` slots are closed.
    // This guarantees that if the doctor already has 3 patients (waiting, in progress, or seen),
    // the first 3 slots (e.g., 5:00, 5:10, 5:20 PM) are always closed.
    let remainingToLock = Math.max(0, occupiedCount - bookedSlotsCount);
    for (let i = 0; i < slots.length && remainingToLock > 0; i += 1) {
      if (!slots[i].isBooked) {
        slots[i].isBooked = true;
        remainingToLock -= 1;
      }
    }

    return slots;
  }

  getNextSlotTime(clinicId: ClinicId, date: string): string {
    const slots = this.getDayTimeSlots(clinicId, date);
    const firstFree = slots.find((s) => !s.isBooked);
    if (firstFree) return firstFree.time;
    const db = this.loadDb();
    const targetDate = date || TODAY_ISO;
    const { takenTimes, occupiedCount } = this.getOccupiedCasesForDay(db, clinicId, targetDate);
    for (let i = occupiedCount; i < 200; i += 1) {
      const candidate = this.computeSlotTimeFromCount(clinicId, i);
      if (!takenTimes.has(candidate)) {
        return candidate;
      }
    }
    return this.computeSlotTimeFromCount(clinicId, occupiedCount);
  }

  formatAppointmentTime(hhmm: string | undefined, lang: 'ar' | 'en'): string {
    if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return hhmm || '-';
    const [hStr, mStr] = hhmm.split(':');
    const h24 = Number(hStr);
    const mm = mStr.padStart(2, '0');
    const isPm = h24 >= 12;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    if (lang === 'en') {
      return `${h12}:${mm} ${isPm ? 'PM' : 'AM'}`;
    }
    return `${h12}:${mm} ${isPm ? 'م' : 'ص'}`;
  }

  getAllQueue(): QueueEntry[] {
    return this.loadDb().queue;
  }

  getQueue(clinicId?: ClinicId, date?: string): QueueEntry[] {
    const targetDate = date || TODAY_ISO;
    return this.loadDb().queue.filter((q) => {
      const clinicMatch = clinicId ? q.clinicId === clinicId : true;
      const dateMatch = q.date === targetDate;
      return clinicMatch && dateMatch;
    });
  }

  addToQueue(payload: {
    patientId: string;
    clinicId: ClinicId;
    visitType: VisitType;
    isPregnancyFollowUp: boolean;
    bookingSource: 'reception' | 'portal';
    date?: string;
    preferredTime?: string;
    notes?: string;
  }): QueueEntry {
    const db = this.loadDb();
    const patient = db.patients.find((p) => p.id === payload.patientId);
    if (!patient) {
      throw new Error('لم يتم العثور على بيانات المريضة');
    }
    const targetDate = payload.date || TODAY_ISO;
    const sameClinicDayCount = db.queue.filter(
      (q) => q.clinicId === payload.clinicId && q.date === targetDate
    ).length;
    const prefix = payload.clinicId === 'clinic_1' ? 'A' : 'B';
    const ticketNumber = `${prefix}-${String(sameClinicDayCount + 1).padStart(2, '0')}`;

    const daySlots = this.getDayTimeSlots(payload.clinicId, targetDate);
    const requestedTime = this.normalizeTimeHHMM(payload.preferredTime);
    const requestedSlot = requestedTime
      ? daySlots.find((s) => s.time === requestedTime)
      : undefined;
    const appointmentTime =
      requestedSlot && !requestedSlot.isBooked
        ? requestedSlot.time
        : this.getNextSlotTime(payload.clinicId, targetDate);

    const now = new Date();
    const arrivalTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const entry: QueueEntry = {
      id: `q-${Date.now()}`,
      ticketNumber,
      patientId: patient.id,
      patientName: patient.fullName,
      patientPhone: patient.phone,
      patientFileNumber: patient.fileNumber,
      clinicId: payload.clinicId,
      visitType: payload.visitType,
      isPregnancyFollowUp: payload.isPregnancyFollowUp || payload.visitType === 'متابعة حمل',
      status: 'waiting',
      arrivalTime,
      appointmentTime,
      date: targetDate,
      bookingSource: payload.bookingSource,
      notes: payload.notes,
    };

    db.queue = [...db.queue, entry];
    this.saveDb(db);
    return entry;
  }

  updateQueueStatus(queueId: string, status: QueueStatus): QueueEntry | undefined {
    const db = this.loadDb();
    const idx = db.queue.findIndex((q) => q.id === queueId);
    if (idx === -1) return undefined;

    if (status === 'in_progress') {
      const clinicId = db.queue[idx].clinicId;
      const date = db.queue[idx].date;
      db.queue = db.queue.map((item) =>
        item.clinicId === clinicId && item.date === date && item.status === 'in_progress'
          ? { ...item, status: 'completed' }
          : item
      );
    }

    db.queue[idx] = { ...db.queue[idx], status };
    this.saveDb(db);
    return db.queue[idx];
  }

  removeFromQueue(queueId: string): void {
    const db = this.loadDb();
    db.queue = db.queue.filter((q) => q.id !== queueId);
    this.saveDb(db);
  }

  getPrescriptions(patientId?: string): Prescription[] {
    const list = this.loadDb().prescriptions;
    if (!patientId) return list;
    return list.filter((rx) => rx.patientId === patientId);
  }

  savePrescription(
    payload: Omit<Prescription, 'id'>,
    options: { syncToTimeline?: boolean; existingId?: string } = { syncToTimeline: true }
  ): Prescription {
    const db = this.loadDb();
    const existingIdx = options.existingId
      ? db.prescriptions.findIndex((r) => r.id === options.existingId)
      : -1;

    const rx: Prescription = {
      ...payload,
      labTests: payload.labTests || [],
      id: existingIdx !== -1 ? options.existingId! : `rx-${Date.now()}`,
    };

    if (existingIdx !== -1) {
      db.prescriptions[existingIdx] = rx;
    } else {
      db.prescriptions = [rx, ...db.prescriptions];
    }

    const pIdx = db.patients.findIndex((p) => p.id === payload.patientId);
    const patient = pIdx !== -1 ? db.patients[pIdx] : undefined;

    if (pIdx !== -1) {
      db.patients[pIdx] = {
        ...db.patients[pIdx],
        lastVisitDate: payload.date,
      };
    }

    // Always sync linked visit entry in the patient's medical timeline
    if (options.syncToTimeline !== false) {
      const medsSummary = rx.items.map((i) => i.medicationName).join('، ');
      const labsSummary =
        rx.labTests.length > 0
          ? ` | تحاليل مطلوبة: ${rx.labTests.map((l) => l.testName).join('، ')}`
          : '';
      const notesStr = `${medsSummary ? `العلاج: ${medsSummary}` : ''}${labsSummary}${
        payload.instructions ? ` — ${payload.instructions}` : ''
      }`;
      const linkedVisitIdx = db.visits.findIndex((v) => v.prescriptionId === rx.id);
      if (linkedVisitIdx !== -1) {
        db.visits[linkedVisitIdx] = {
          ...db.visits[linkedVisitIdx],
          patientId: payload.patientId,
          date: payload.date,
          clinicId: payload.clinicId,
          diagnosis: payload.diagnosis || 'متابعة علاجية',
          clinicalNotes: notesStr,
        };
      } else {
        const visitRecord: MedicalVisitRecord = {
          id: `v-rx-${Date.now()}`,
          patientId: payload.patientId,
          date: payload.date,
          clinicId: payload.clinicId,
          visitType: patient?.isPregnant ? 'متابعة حمل' : 'كشف',
          isPregnancyFollowUp: Boolean(patient?.isPregnant),
          pregnancyWeek: patient?.currentPregnancyWeek,
          symptoms: 'روشتة إلكترونية صادرة من العيادة',
          diagnosis: payload.diagnosis || 'متابعة علاجية',
          clinicalNotes: notesStr,
          linkedDocumentIds: [],
          prescriptionId: rx.id,
        };
        db.visits = [visitRecord, ...db.visits];
      }
    }

    this.saveDb(db);
    return rx;
  }

  getPermissions(): PermissionsMatrix {
    return this.loadDb().permissions;
  }

  updateRolePermissions(role: StaffRole, patch: Partial<RolePermissions>): PermissionsMatrix {
    const db = this.loadDb();
    db.permissions = {
      ...db.permissions,
      [role]: {
        ...db.permissions[role],
        ...patch,
      },
    };
    this.saveDb(db);
    return db.permissions;
  }

  getCapacityConfig(): ClinicCapacityMap {
    return this.loadDb().capacity;
  }

  getClinicDayCapacityStatus(clinicId: ClinicId, date: string): ClinicDayCapacityStatus {
    const db = this.loadDb();
    const targetDate = date || TODAY_ISO;
    const clinicCfg = db.capacity[clinicId];
    const override = clinicCfg.dateOverrides[targetDate];
    const limit = Math.max(0, override?.limit ?? clinicCfg.defaultDailyLimit);
    const manualClosed = Boolean(override?.manualClosed);
    const { occupiedCount: bookedCount } = this.getOccupiedCasesForDay(db, clinicId, targetDate);
    const remaining = Math.max(0, limit - bookedCount);
    const isFull = bookedCount >= limit;
    return {
      limit,
      bookedCount,
      remaining,
      isFull,
      manualClosed,
      isClosed: isFull || manualClosed,
    };
  }

  setClinicDefaultLimit(clinicId: ClinicId, limit: number): ClinicCapacityMap {
    const db = this.loadDb();
    db.capacity[clinicId].defaultDailyLimit = Math.max(1, Math.round(limit));
    this.saveDb(db);
    return db.capacity;
  }

  setClinicDateCapacity(
    clinicId: ClinicId,
    date: string,
    limit: number,
    manualClosed?: boolean
  ): ClinicCapacityMap {
    const db = this.loadDb();
    const prev = db.capacity[clinicId].dateOverrides[date];
    db.capacity[clinicId].dateOverrides[date] = {
      limit: Math.max(1, Math.round(limit)),
      manualClosed: manualClosed !== undefined ? manualClosed : prev?.manualClosed,
    };
    this.saveDb(db);
    return db.capacity;
  }

  classifyVisitType(params: {
    phone?: string;
    patientId?: string;
    requestedType: VisitType;
    targetDate?: string;
  }): VisitClassificationResult {
    if (params.requestedType === 'متابعة حمل') {
      return { visitType: 'متابعة حمل', isAutoConsultation: false };
    }
    if (params.requestedType === 'استشارة') {
      return { visitType: 'استشارة', isAutoConsultation: false };
    }

    const db = this.loadDb();
    const targetDate = params.targetDate || TODAY_ISO;
    const cleanPhone = params.phone?.trim();
    const patient = params.patientId
      ? db.patients.find((p) => p.id === params.patientId)
      : cleanPhone
      ? db.patients.find((p) => p.phone === cleanPhone)
      : undefined;

    if (!patient) {
      return { visitType: 'كشف', isAutoConsultation: false };
    }

    // Find all prior "كشف" dates from visits and non-cancelled queue entries
    const examDates: string[] = [];
    for (const v of db.visits) {
      if (v.patientId === patient.id && v.visitType === 'كشف' && v.date <= targetDate) {
        examDates.push(v.date);
      }
    }
    for (const q of db.queue) {
      if (
        q.patientId === patient.id &&
        q.visitType === 'كشف' &&
        q.status !== 'cancelled' &&
        q.date < targetDate
      ) {
        examDates.push(q.date);
      }
    }

    if (examDates.length === 0) {
      return { visitType: 'كشف', isAutoConsultation: false };
    }

    examDates.sort((a, b) => b.localeCompare(a));
    const lastExamDate = examDates[0];
    const diffMs =
      new Date(`${targetDate}T00:00:00`).getTime() -
      new Date(`${lastExamDate}T00:00:00`).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= 14) {
      return {
        visitType: 'استشارة',
        isAutoConsultation: true,
        lastExamDate,
        daysSinceLastExam: diffDays,
      };
    }

    return {
      visitType: 'كشف',
      isAutoConsultation: false,
      lastExamDate,
      daysSinceLastExam: diffDays,
    };
  }

  submitSelfBooking(payload: SelfBookingPayload): {
    patient: Patient;
    queueEntry: QueueEntry;
    classification: VisitClassificationResult;
  } {
    const targetDate = payload.preferredDate || TODAY_ISO;
    const capStatus = this.getClinicDayCapacityStatus(payload.clinicId, targetDate);
    if (capStatus.isClosed) {
      throw new Error(
        capStatus.manualClosed
          ? 'عذراً، تم إغلاق باب الحجز لهذا الفرع في هذا اليوم من قِبل إدارة العيادة.'
          : 'عذراً، تم اكتمال الحجوزات المتاحة في هذا اليوم — الحجز مغلق.'
      );
    }

    const db = this.loadDb();
    const cleanPhone = payload.phone.trim();
    let patient = db.patients.find((p) => p.phone === cleanPhone);

    const classification = this.classifyVisitType({
      phone: cleanPhone,
      patientId: patient?.id,
      requestedType: payload.visitTypeSelection,
      targetDate,
    });
    const visitType: VisitType = classification.visitType;
    const isPregnancy = visitType === 'متابعة حمل';

    if (!patient) {
      const nextNumber = 101 + db.patients.length;
      patient = {
        id: `p-${Date.now()}`,
        fileNumber: `OB-2026-${nextNumber}`,
        fullName: payload.fullName.trim(),
        phone: cleanPhone,
        age: 28,
        isPregnant: isPregnancy,
        chronicConditions: [],
        allergies: [],
        createdAt: TODAY_ISO,
      };
      db.patients = [patient, ...db.patients];
      this.saveDb(db);
    }

    const autoNote = classification.isAutoConsultation
      ? `استشارة تلقائية (آخر كشف بتاريخ ${classification.lastExamDate} خلال 14 يوماً)`
      : '';
    const mergedNotes = [payload.notes?.trim(), autoNote, 'حجز ذاتي عبر بوابة المريض']
      .filter(Boolean)
      .join(' · ');

    const daySlots = this.getDayTimeSlots(payload.clinicId, targetDate);
    const normalizedPreferred = this.normalizeTimeHHMM(payload.preferredTime);
    if (
      normalizedPreferred &&
      daySlots.some((s) => s.time === normalizedPreferred && s.isBooked)
    ) {
      throw new Error('عذراً، هذا الموعد تم حجزه للتو. يرجى اختيار وقت آخر متاح.');
    }

    const queueEntry = this.addToQueue({
      patientId: patient.id,
      clinicId: payload.clinicId,
      visitType,
      isPregnancyFollowUp: isPregnancy,
      bookingSource: 'portal',
      date: targetDate,
      preferredTime: normalizedPreferred,
      notes: mergedNotes,
    });

    return { patient, queueEntry, classification };
  }

  resetDemoData(): void {
    const seed: ClinicDatabaseSnapshot = {
      patients: INITIAL_PATIENTS,
      documents: INITIAL_DOCUMENTS,
      visits: INITIAL_VISITS,
      queue: INITIAL_QUEUE,
      prescriptions: INITIAL_PRESCRIPTIONS,
      sketches: [],
      permissions: DEFAULT_PERMISSIONS,
      capacity: DEFAULT_CAPACITY_CONFIG,
    };
    this.saveDb(seed);
  }
}

export const clinicService: IClinicService = new LocalClinicService();
