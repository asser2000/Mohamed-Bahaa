import { CLINICS, DOCTOR_PROFILE, Prescription, QueueEntry, Patient } from '../types/clinic';

function escapeHtml(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const MOTHER_BABY_WATERMARK_SVG = `
<svg viewBox="0 0 200 200" fill="none" stroke="#7D5A5A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="width:240px;height:240px;">
  <path d="M84 30 C112 20, 146 36, 145 72 C144 92, 134 108, 128 118"/>
  <path d="M108 42 C122 46, 128 60, 124 72 C121 82, 112 88, 102 90"/>
  <path d="M82 32 C62 44, 52 70, 56 96 C59 116, 52 138, 56 158"/>
  <path d="M88 54 C96 50, 106 54, 108 66 C110 78, 103 88, 94 94"/>
  <circle cx="96" cy="108" r="14"/>
  <path d="M84 118 C74 128, 72 146, 82 158 C92 168, 112 168, 122 154"/>
  <path d="M64 110 C68 134, 80 158, 104 170 C124 178, 146 164, 146 138 C146 122, 136 108, 122 104"/>
  <path d="M110 124 C118 128, 122 136, 118 144 C114 150, 104 152, 96 146"/>
  <path d="M90 126 C86 132, 86 140, 92 144"/>
  <path d="M68 136 C74 152, 88 164, 104 166"/>
</svg>
`;

const PRINT_ROOT_ID = 'bahaa-print-root';
const PRINT_STYLE_ID = 'bahaa-print-style';

function ensurePrintStyles(pageMargin: string): void {
  let styleEl = document.getElementById(PRINT_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = PRINT_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    #${PRINT_ROOT_ID} {
      display: none;
    }
    #${PRINT_ROOT_ID}.bahaa-measuring {
      display: block !important;
      position: fixed !important;
      left: -200vw !important;
      top: 0 !important;
      width: 148mm !important;
      height: 210mm !important;
      visibility: hidden !important;
      pointer-events: none !important;
      z-index: -1 !important;
    }
    @media print {
      @page {
        size: A5 portrait;
        margin: ${pageMargin};
      }
      html, body {
        width: 148mm !important;
        min-height: 210mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body > *:not(#${PRINT_ROOT_ID}) {
        display: none !important;
      }
      #${PRINT_ROOT_ID} {
        display: block !important;
        position: static !important;
        width: 148mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        visibility: visible !important;
      }
    }
  `;
}

/**
 * Mounts printable markup directly on document.body outside #root and triggers
 * window.print() SYNCHRONOUSLY inside the user click gesture so Chromium never blocks it.
 */
function printMarkupSynchronously(
  scopedCss: string,
  bodyHtml: string,
  pageMargin: string,
  onAfterMount?: (container: HTMLElement) => void
): boolean {
  ensurePrintStyles(pageMargin);

  let root = document.getElementById(PRINT_ROOT_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = PRINT_ROOT_ID;
    document.body.appendChild(root);
  }

  root.innerHTML = `<style>${scopedCss}</style>${bodyHtml}`;

  if (onAfterMount) {
    root.classList.add('bahaa-measuring');
    // Force layout flush so scrollHeight/clientHeight are accurate before printing
    void root.offsetHeight;
    onAfterMount(root);
    root.classList.remove('bahaa-measuring');
  }

  const cleanup = () => {
    window.removeEventListener('afterprint', cleanup);
    const el = document.getElementById(PRINT_ROOT_ID);
    if (el) {
      el.innerHTML = '';
    }
  };
  window.addEventListener('afterprint', cleanup);

  try {
    window.print();
    return true;
  } catch {
    return false;
  }
}

function downloadHtmlFile(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface PrintablePrescriptionPayload {
  patientName: string;
  patientAge?: number;
  patientFileNumber?: string;
  patientAllergies?: string[];
  clinicId: Prescription['clinicId'];
  date: string;
  diagnosis: string;
  items: Prescription['items'];
  labTests: Prescription['labTests'];
  instructions: string;
  followUpDate?: string;
}

function getPrescriptionBaseScale(rx: PrintablePrescriptionPayload): number {
  const itemCount = rx.items.length + rx.labTests.length;
  if (itemCount === 0) return 1.0;
  if (itemCount <= 2) return 1.08;
  if (itemCount <= 4) return 1.0;
  if (itemCount <= 6) return 0.94;
  if (itemCount <= 8) return 0.87;
  if (itemCount <= 11) return 0.8;
  return 0.72;
}

function buildPrescriptionParts(rx: PrintablePrescriptionPayload): {
  scopedCss: string;
  bodyHtml: string;
  standaloneCss: string;
} {
  const baseScale = getPrescriptionBaseScale(rx);

  const medsHtml =
    rx.items.length > 0
      ? `<ol class="bp-med-list">${rx.items
          .map(
            (item, idx) => `
          <li class="bp-med-item">
            <div class="bp-med-title-row">
              <span class="bp-num" dir="ltr">${idx + 1}.</span>
              <span class="bp-med-name" dir="ltr">${escapeHtml(item.medicationName)}</span>
            </div>
            <div class="bp-med-meta">
              <span class="bp-dosage">${escapeHtml(item.dosage)}</span>
              <span class="bp-dot">·</span>
              <span>${escapeHtml(item.frequency)}</span>
              <span class="bp-dot">·</span>
              <span>لمدة ${escapeHtml(item.duration)}</span>
            </div>
            ${item.notes ? `<p class="bp-note">${escapeHtml(item.notes)}</p>` : ''}
          </li>`
          )
          .join('')}</ol>`
      : '';

  const labsHtml =
    rx.labTests.length > 0
      ? `<div class="bp-labs-section">
          <div class="bp-labs-head">
            <span>التحاليل والأشعة المطلوبة</span>
            <span dir="ltr">Requested Investigations</span>
          </div>
          <ul class="bp-lab-list">${rx.labTests
            .map(
              (lab, idx) => `
            <li class="bp-lab-item">
              <div class="bp-med-title-row">
                <span class="bp-num" dir="ltr">${idx + 1}.</span>
                <span class="bp-lab-name">${escapeHtml(lab.testName)}</span>
              </div>
              ${lab.notes ? `<p class="bp-note">${escapeHtml(lab.notes)}</p>` : ''}
            </li>`
            )
            .join('')}</ul>
        </div>`
      : '';

  const allergyHtml =
    rx.patientAllergies && rx.patientAllergies.length > 0
      ? `<div class="bp-allergy-box">تنبيه حساسية: ${escapeHtml(rx.patientAllergies.join('، '))}</div>`
      : '';

  const instructionsHtml =
    rx.instructions || rx.followUpDate
      ? `<div class="bp-instructions-box">
          ${rx.instructions ? `<p><strong>تعليمات:</strong> ${escapeHtml(rx.instructions)}</p>` : ''}
          ${
            rx.followUpDate
              ? `<p class="bp-followup"><strong>موعد الاستشارة القادمة:</strong> <span dir="ltr" class="bp-mono">${escapeHtml(
                  rx.followUpDate
                )}</span></p>`
              : ''
          }
        </div>`
      : '';

  const scopedCss = `
    .bp-sheet {
      box-sizing: border-box;
      position: relative;
      width: 148mm;
      height: 210mm;
      padding: 9mm 9mm 8mm 9mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
      color: #23272A;
      font-family: 'IBM Plex Sans Arabic', 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
      overflow: hidden;
      direction: rtl;
    }
    .bp-sheet * { box-sizing: border-box; margin: 0; padding: 0; }
    .bp-header {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      align-items: start;
      border-bottom: 1.5px solid #B99892;
      padding-bottom: 8px;
      flex-shrink: 0;
    }
    .bp-head-ar { text-align: right; }
    .bp-head-en { text-align: left; direction: ltr; }
    .bp-eyebrow { font-size: 9.5px; font-weight: 700; color: #B47971; line-height: 1.1; }
    .bp-dr-ar { margin-top: 3px; font-size: 15px; font-weight: 800; color: #6E4E4E; line-height: 1.25; }
    .bp-dr-en { margin-top: 3px; font-size: 12px; font-weight: 800; color: #6E4E4E; line-height: 1.25; }
    .bp-cred-bold { margin-top: 4px; font-size: 8.5px; font-weight: 700; color: #23272A; line-height: 1.45; }
    .bp-cred-sub { margin-top: 2px; font-size: 7.8px; color: #4A4E52; line-height: 1.45; }
    .bp-meta-bar {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
      border-bottom: 1px solid #E8DEDC;
      padding: 6px 0;
      font-size: 10px;
      flex-shrink: 0;
    }
    .bp-meta-group { display: flex; align-items: baseline; gap: 10px; white-space: nowrap; }
    .bp-label { color: #7A5E5A; font-weight: 600; }
    .bp-val { color: #23272A; font-weight: 700; }
    .bp-mono { font-family: 'IBM Plex Mono', monospace; font-variant-numeric: tabular-nums; }
    .bp-diag-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
      border-bottom: 1px solid #F4ECEA;
      padding: 5px 0;
      flex-shrink: 0;
    }
    .bp-diag-text { font-size: 10.5px; font-weight: 700; color: #23272A; }
    .bp-diag-text .bp-lbl { color: #8A5E5A; }
    .bp-rx-symbol {
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 20px;
      font-weight: 700;
      font-style: italic;
      color: #8A5E5A;
      line-height: 1;
    }
    .bp-allergy-box {
      margin-top: 5px;
      padding: 3px 8px;
      border: 1px solid #FECDD3;
      background: #FFF1F2;
      color: #9F1239;
      font-size: 9px;
      font-weight: 700;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .bp-body-area {
      position: relative;
      flex: 1;
      min-height: 0;
      overflow: hidden;
      padding: 6px 0;
      display: flex;
      flex-direction: column;
    }
    .bp-watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0.07;
      pointer-events: none;
    }
    .bp-rx-scalable {
      position: relative;
      z-index: 2;
      width: 100%;
      transform-origin: top right;
      transform: scale(${baseScale});
      font-size: 11px;
    }
    .bp-med-list, .bp-lab-list { list-style: none; }
    .bp-med-item, .bp-lab-item { padding: 5px 0; border-bottom: 1px solid #EFE8E6; }
    .bp-med-title-row { display: flex; align-items: baseline; gap: 6px; }
    .bp-num {
      width: 16px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      font-weight: 700;
      color: #B47971;
      flex-shrink: 0;
    }
    .bp-med-name { font-size: 12px; font-weight: 800; color: #23272A; }
    .bp-lab-name { font-size: 11px; font-weight: 700; color: #23272A; }
    .bp-med-meta {
      margin-top: 2px;
      padding-right: 22px;
      font-size: 10px;
      color: #3F4449;
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .bp-dosage { font-weight: 700; color: #6E4E4E; }
    .bp-dot { color: #C7B8B5; }
    .bp-note { margin-top: 2px; padding-right: 22px; font-size: 9px; color: #6B5B59; }
    .bp-labs-section { margin-top: 8px; border-top: 1px solid #DFD2CE; padding-top: 6px; }
    .bp-labs-head {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 800;
      color: #6E4E4E;
      border-bottom: 1px solid #F4ECEA;
      padding-bottom: 3px;
      margin-bottom: 2px;
    }
    .bp-labs-head span:last-child { font-size: 8.5px; color: #8A5E5A; font-weight: 600; }
    .bp-instructions-box {
      margin-top: 8px;
      border-top: 1px dashed #E2D6D3;
      padding-top: 6px;
      font-size: 9.5px;
      color: #4A4E52;
      line-height: 1.5;
    }
    .bp-followup { margin-top: 2px; color: #6E4E4E; }
    .bp-footer {
      border-top: 1.5px solid #B99892;
      padding-top: 6px;
      font-size: 8.2px;
      color: #3B3F44;
      flex-shrink: 0;
    }
    .bp-footer .bp-addr { line-height: 1.5; margin-bottom: 5px; }
    .bp-footer .bp-addr strong { color: #6E4E4E; }
    .bp-foot-bottom {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #EFE8E6;
      padding-top: 4px;
    }
    .bp-phones {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 9.2px;
      font-weight: 700;
      color: #6E4E4E;
    }
    .bp-social { font-size: 7.5px; color: #5A5E63; margin-top: 1px; }
    .bp-tagline { font-size: 10px; font-weight: 800; color: #B47971; white-space: nowrap; }
  `;

  const bodyHtml = `
    <div class="bp-sheet" dir="rtl">
      <div>
        <header class="bp-header">
          <div class="bp-head-ar">
            <p class="bp-eyebrow">دكتور</p>
            <h1 class="bp-dr-ar">محمد أحمد بهاء الدين</h1>
            <p class="bp-cred-bold">استشاري وأستاذ م النساء والتوليد<br/>والعقم والمناظير والحقن المجهري</p>
            <p class="bp-cred-sub">دكتوراه النساء والتوليد - القصر العيني، جامعة القاهرة<br/>عضو الجمعية الأوروبية لأطفال الأنابيب · زميل الكلية الملكية بإنجلترا</p>
          </div>
          <div class="bp-head-en">
            <p class="bp-eyebrow">Doctor</p>
            <h2 class="bp-dr-en">Dr. Mohamed Ahmed Bahaa Eldin</h2>
            <p class="bp-cred-bold">Consultant &amp; Assistant Professor<br/>of Obstetrics &amp; Gynecology</p>
            <p class="bp-cred-sub">M.D Cairo University - Kasr Alaini Hospital<br/>Member of ESHRE · MRCOG</p>
          </div>
        </header>

        <div class="bp-meta-bar">
          <div class="bp-meta-group">
            <span class="bp-label">الاسم:</span>
            <span class="bp-val">${escapeHtml(rx.patientName || '—')}</span>
            ${rx.patientAge ? `<span class="bp-label bp-mono">(${escapeHtml(rx.patientAge)} سنة)</span>` : ''}
          </div>
          <div class="bp-meta-group">
            <span><span class="bp-label">التاريخ:</span> <span class="bp-val bp-mono" dir="ltr">${escapeHtml(rx.date)}</span></span>
            <span><span class="bp-label">ملف:</span> <span class="bp-val bp-mono" dir="ltr">${escapeHtml(rx.patientFileNumber || '—')}</span></span>
          </div>
        </div>

        <div class="bp-diag-row">
          <p class="bp-diag-text"><span class="bp-lbl">التشخيص: </span>${escapeHtml(rx.diagnosis || '—')}</p>
          <span class="bp-rx-symbol" dir="ltr">Rx</span>
        </div>
        ${allergyHtml}
      </div>

      <div class="bp-body-area" data-bp-body>
        <div class="bp-watermark">${MOTHER_BABY_WATERMARK_SVG}</div>
        <div class="bp-rx-scalable" data-bp-scalable>
          ${medsHtml}
          ${labsHtml}
          ${instructionsHtml}
        </div>
      </div>

      <footer class="bp-footer">
        <div class="bp-addr">
          <p><strong>عيادة المعادي: </strong>٢٩ شارع النصر، المعادي الجديدة، أمام سيراميكا كليوباترا - الدور الأرضي</p>
          <p><strong>عيادة التجمع: </strong>شارع التسعين الشمالي - عيادات "كايرو ميديكال سنتر CMC" الدور الثالث - عيادة ٣٠٨ القاهرة الجديدة</p>
        </div>
        <div class="bp-foot-bottom">
          <div>
            <p class="bp-phones" dir="ltr">${escapeHtml(DOCTOR_PROFILE.phones)}</p>
            <p class="bp-social" dir="ltr">${escapeHtml(DOCTOR_PROFILE.socialLabel)}</p>
          </div>
          <p class="bp-tagline">${escapeHtml(DOCTOR_PROFILE.tagline)}</p>
        </div>
      </footer>
    </div>
  `;

  const standaloneCss = `
    @page { size: A5 portrait; margin: 0; }
    html, body {
      width: 148mm;
      height: 210mm;
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    ${scopedCss}
  `;

  return { scopedCss, bodyHtml, standaloneCss };
}

function applyPrescriptionAutoFit(container: HTMLElement): void {
  const bodyArea = container.querySelector('[data-bp-body]') as HTMLElement | null;
  const scalable = container.querySelector('[data-bp-scalable]') as HTMLElement | null;
  if (!bodyArea || !scalable) return;

  // Reset transform before measuring natural content height
  scalable.style.width = '100%';
  scalable.style.transform = 'scale(1)';
  const availH = bodyArea.clientHeight - 10;
  const contentH = scalable.scrollHeight;
  if (availH <= 0 || contentH <= 0) return;

  let scale = Math.min(availH / contentH, 1.16);
  if (scale < 0.56) scale = 0.56;
  scalable.style.transformOrigin = 'top right';
  scalable.style.width = `${(100 / scale).toFixed(2)}%`;
  scalable.style.transform = `scale(${scale.toFixed(3)})`;

  const reflowH = scalable.scrollHeight * scale;
  if (reflowH > availH) {
    scale = Math.max(0.55, scale * (availH / reflowH));
    scalable.style.width = `${(100 / scale).toFixed(2)}%`;
    scalable.style.transform = `scale(${scale.toFixed(3)})`;
  }
}

export function printPrescriptionA5(rx: PrintablePrescriptionPayload): boolean {
  const { scopedCss, bodyHtml } = buildPrescriptionParts(rx);
  return printMarkupSynchronously(scopedCss, bodyHtml, '0', applyPrescriptionAutoFit);
}

export function downloadPrescriptionA5Html(rx: PrintablePrescriptionPayload): void {
  const { standaloneCss, bodyHtml } = buildPrescriptionParts(rx);
  const fullHtml = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>روشتة طبية — ${escapeHtml(rx.patientName)}</title>
  <style>${standaloneCss}</style>
</head>
<body>
  ${bodyHtml}
  <script>
    (function() {
      var bodyArea = document.querySelector('[data-bp-body]');
      var scalable = document.querySelector('[data-bp-scalable]');
      if (bodyArea && scalable) {
        scalable.style.width = '100%';
        scalable.style.transform = 'scale(1)';
        var availH = bodyArea.clientHeight - 10;
        var contentH = scalable.scrollHeight;
        if (availH > 0 && contentH > 0) {
          var scale = Math.min(availH / contentH, 1.16);
          if (scale < 0.56) scale = 0.56;
          scalable.style.transformOrigin = 'top right';
          scalable.style.width = (100 / scale).toFixed(2) + '%';
          scalable.style.transform = 'scale(' + scale.toFixed(3) + ')';
          var reflowH = scalable.scrollHeight * scale;
          if (reflowH > availH) {
            scale = Math.max(0.55, scale * (availH / reflowH));
            scalable.style.width = (100 / scale).toFixed(2) + '%';
            scalable.style.transform = 'scale(' + scale.toFixed(3) + ')';
          }
        }
      }
      window.addEventListener('load', function() { setTimeout(function() { window.print(); }, 200); });
    })();
  </script>
</body>
</html>`;
  const safeFile = (rx.patientFileNumber || rx.date || 'prescription').replace(/[^a-zA-Z0-9_-]/g, '-');
  downloadHtmlFile(fullHtml, `rx-${safeFile}.html`);
}

function buildQueueTicketParts(params: {
  patient: Patient;
  queueEntry: QueueEntry;
  formattedTime: string;
  isAutoConsultation?: boolean;
  lastExamDate?: string;
}): { scopedCss: string; bodyHtml: string; standaloneCss: string } {
  const { patient, queueEntry, formattedTime, isAutoConsultation, lastExamDate } = params;
  const clinic = CLINICS[queueEntry.clinicId];

  const scopedCss = `
    .bt-wrap {
      box-sizing: border-box;
      width: 148mm;
      padding: 10mm;
      background: #ffffff;
      color: #23272A;
      font-family: 'IBM Plex Sans Arabic', 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
      direction: rtl;
    }
    .bt-wrap * { box-sizing: border-box; margin: 0; padding: 0; }
    .bt-ticket {
      border: 1.5px dashed #B99892;
      border-radius: 12px;
      padding: 18px 20px;
      margin: 0 auto;
    }
    .bt-head { text-align: center; border-bottom: 1.5px solid #E8DEDC; padding-bottom: 12px; }
    .bt-dr { font-size: 16px; font-weight: 800; color: #6E4E4E; }
    .bt-sub { font-size: 10px; color: #5A5E63; margin-top: 3px; }
    .bt-tag { font-size: 10px; font-weight: 700; color: #B47971; margin-top: 3px; }
    .bt-numbers {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #E8DEDC;
    }
    .bt-lbl { font-size: 10px; color: #7A5E5A; }
    .bt-ticket-no {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 28px;
      font-weight: 800;
      color: #6E4E4E;
    }
    .bt-file-no {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: #23272A;
    }
    .bt-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 14px;
      padding: 12px 0;
      font-size: 11px;
    }
    .bt-val { font-weight: 700; color: #23272A; margin-top: 2px; }
    .bt-time { font-size: 14px; font-weight: 800; color: #6E4E4E; }
    .bt-full { grid-column: 1 / -1; }
    .bt-notice {
      margin-top: 8px;
      border: 1px solid #FDE68A;
      background: #FFFBEB;
      color: #78350F;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 10.5px;
      font-weight: 700;
      line-height: 1.6;
      text-align: center;
    }
    .bt-auto-note { font-size: 9.5px; color: #065F46; font-weight: 600; margin-top: 2px; }
    .bt-foot {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #E8DEDC;
      text-align: center;
      font-size: 9.5px;
      color: #6B5B59;
    }
  `;

  const bodyHtml = `
    <div class="bt-wrap" dir="rtl">
      <div class="bt-ticket">
        <div class="bt-head">
          <p class="bt-dr">${escapeHtml(DOCTOR_PROFILE.name)}</p>
          <p class="bt-sub">${escapeHtml(DOCTOR_PROFILE.title)}</p>
          <p class="bt-tag">${escapeHtml(DOCTOR_PROFILE.tagline)}</p>
        </div>

        <div class="bt-numbers">
          <div>
            <p class="bt-lbl">رقم الدور</p>
            <p class="bt-ticket-no" dir="ltr">${escapeHtml(queueEntry.ticketNumber)}</p>
          </div>
          <div style="text-align:left">
            <p class="bt-lbl">رقم الملف الطبي</p>
            <p class="bt-file-no" dir="ltr">${escapeHtml(patient.fileNumber)}</p>
          </div>
        </div>

        <div class="bt-grid">
          <div>
            <p class="bt-lbl">اسم المريضة</p>
            <p class="bt-val">${escapeHtml(patient.fullName)}</p>
          </div>
          <div>
            <p class="bt-lbl">رقم الهاتف</p>
            <p class="bt-val" dir="ltr" style="text-align:right">${escapeHtml(patient.phone)}</p>
          </div>
          <div>
            <p class="bt-lbl">العيادة</p>
            <p class="bt-val">${escapeHtml(clinic.shortName)}</p>
          </div>
          <div>
            <p class="bt-lbl">تاريخ الموعد</p>
            <p class="bt-val" dir="ltr" style="text-align:right">${escapeHtml(queueEntry.date)}</p>
          </div>
          <div>
            <p class="bt-lbl">الموعد المحدد للدخول</p>
            <p class="bt-time">الساعة ${escapeHtml(formattedTime)}</p>
          </div>
          <div>
            <p class="bt-lbl">نوع الزيارة</p>
            <p class="bt-val" style="color:#6E4E4E">${escapeHtml(queueEntry.visitType)}</p>
            ${
              isAutoConsultation
                ? `<p class="bt-auto-note">استشارة تلقائية (آخر كشف: ${escapeHtml(lastExamDate)})</p>`
                : ''
            }
          </div>
          <div class="bt-full">
            <p class="bt-lbl">العنوان</p>
            <p class="bt-val" style="font-size:10px;font-weight:600">${escapeHtml(clinic.address)}</p>
          </div>
        </div>

        <div class="bt-notice">
          تنبيه هام: في حال فوات موعد دوركم، سيتم انتظار حالتين ثم الدخول مباشرةً بعدهما.
        </div>

        <div class="bt-foot">
          للاستفسار والتواصل: <span dir="ltr">${escapeHtml(clinic.phone)}</span>
        </div>
      </div>
    </div>
  `;

  const standaloneCss = `
    @page { size: A5 portrait; margin: 0; }
    html, body {
      width: 148mm;
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    ${scopedCss}
  `;

  return { scopedCss, bodyHtml, standaloneCss };
}

export function printQueueTicketA5(params: {
  patient: Patient;
  queueEntry: QueueEntry;
  formattedTime: string;
  isAutoConsultation?: boolean;
  lastExamDate?: string;
}): boolean {
  const { scopedCss, bodyHtml } = buildQueueTicketParts(params);
  return printMarkupSynchronously(scopedCss, bodyHtml, '0');
}

export function downloadQueueTicketA5Html(params: {
  patient: Patient;
  queueEntry: QueueEntry;
  formattedTime: string;
  isAutoConsultation?: boolean;
  lastExamDate?: string;
}): void {
  const { standaloneCss, bodyHtml } = buildQueueTicketParts(params);
  const fullHtml = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>تذكرة حجز — ${escapeHtml(params.queueEntry.ticketNumber)}</title>
  <style>${standaloneCss}</style>
</head>
<body>
  ${bodyHtml}
  <script>window.addEventListener('load', function() { setTimeout(function() { window.print(); }, 200); });</script>
</body>
</html>`;
  const safeTicket = params.queueEntry.ticketNumber.replace(/[^a-zA-Z0-9_-]/g, '-');
  downloadHtmlFile(fullHtml, `ticket-${safeTicket}.html`);
}
