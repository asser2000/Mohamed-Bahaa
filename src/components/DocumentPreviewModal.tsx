import { Download, FileText, Printer, X } from 'lucide-react';
import { DOCTOR_PROFILE, PatientDocument } from '../types/clinic';

interface DocumentPreviewModalProps {
  document: PatientDocument | null;
  patientName?: string;
  patientFileNumber?: string;
  onClose: () => void;
}

export function DocumentPreviewModal({
  document: doc,
  patientName,
  patientFileNumber,
  onClose,
}: DocumentPreviewModalProps) {
  if (!doc) return null;

  const handleDownload = () => {
    if (doc.previewDataUrl) {
      const link = window.document.createElement('a');
      link.href = doc.previewDataUrl;
      link.download = doc.fileName;
      link.click();
      return;
    }
    const content = [
      `${DOCTOR_PROFILE.name} - ${DOCTOR_PROFILE.title}`,
      `المريضة: ${patientName ?? '-'} (${patientFileNumber ?? '-'})`,
      `عنوان المستند: ${doc.title}`,
      `التصنيف: ${doc.category}`,
      `تاريخ الرفع: ${doc.uploadDate}`,
      `الملخص الطبي: ${doc.summaryNote}`,
    ].join('\n');
    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${doc.fileName.replace(/\.[^/.]+$/, '')}_summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label="معاينة المستند الطبي"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 px-6 py-4 dark:border-stone-800">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-stone-900 dark:text-stone-100">
              {doc.title}
            </h3>
            <p className="mt-0.5 text-xs text-stone-500 tabular-nums dark:text-stone-400">
              {doc.category} · {doc.uploadDate} · {doc.fileName} ({doc.fileSize})
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>تنزيل</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-stone-100 p-6 dark:bg-stone-950">
          {doc.previewDataUrl && doc.fileType === 'image' ? (
            <div className="overflow-hidden rounded-lg border border-stone-200 bg-white p-2">
              <img
                src={doc.previewDataUrl}
                alt={doc.title}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[60vh] w-auto rounded object-contain"
              />
            </div>
          ) : doc.previewDataUrl && doc.fileType === 'pdf' ? (
            <iframe
              src={doc.previewDataUrl}
              title={doc.title}
              className="h-[60vh] w-full rounded-lg border border-stone-200 bg-white"
            />
          ) : (
            <div className="mx-auto max-w-2xl rounded-lg border border-stone-200 bg-white p-8 text-stone-900">
              <div className="flex items-start justify-between border-b border-stone-200 pb-4">
                <div>
                  <p className="text-sm font-bold text-[#6E4E4E]">{DOCTOR_PROFILE.name}</p>
                  <p className="text-xs text-stone-500">{DOCTOR_PROFILE.title}</p>
                </div>
                <div className="text-left text-xs text-stone-500 tabular-nums">
                  <p>تاريخ الأرشفة: {doc.uploadDate}</p>
                  <p>المستند: {doc.fileName}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 border-b border-stone-100 pb-5 sm:grid-cols-3">
                <div>
                  <span className="block text-xs text-stone-500">اسم المريضة</span>
                  <span className="mt-1 block text-sm font-semibold text-stone-900">
                    {patientName || 'مريضة مسجلة'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-stone-500">رقم الملف</span>
                  <span className="mt-1 block font-mono text-sm font-semibold text-stone-900 tabular-nums">
                    {patientFileNumber || 'OB-2026'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-stone-500">تصنيف المستند</span>
                  <span className="mt-1 block text-sm font-semibold text-[#6E4E4E]">
                    {doc.category}
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center gap-2 text-stone-800">
                  <FileText className="h-5 w-5 text-[#6E4E4E]" />
                  <h4 className="text-base font-bold">محتوى وملخص المستند المؤرشف</h4>
                </div>
                <p className="mt-3 leading-relaxed text-stone-700">{doc.summaryNote}</p>
              </div>

              <div className="mt-8 border-t border-dashed border-stone-200 pt-4 text-xs text-stone-500">
                <span>تمت الأرشفة بواسطة: {doc.uploadedBy}</span>
                <span className="mx-2">·</span>
                <span>{DOCTOR_PROFILE.socialLabel}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
