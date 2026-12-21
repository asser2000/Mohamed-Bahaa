import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Save, Trash2, Undo2 } from 'lucide-react';
import { Language } from '../i18n/translations';

interface ClinicalSketchPadProps {
  lang: Language;
  onSave: (payload: { title: string; notes: string; imageDataUrl: string }) => void;
  onCancel?: () => void;
  saveButtonLabel?: string;
  compact?: boolean;
}

const COLORS = [
  { value: '#23272A', label: 'أسود' },
  { value: '#6E4E4E', label: 'بني طبي' },
  { value: '#B91C1C', label: 'أحمر' },
  { value: '#1D4ED8', label: 'أزرق' },
  { value: '#047857', label: 'أخضر' },
];

const BRUSH_SIZES = [2, 4, 7, 12];

export function ClinicalSketchPad({
  lang,
  onSave,
  onCancel,
  saveButtonLabel,
  compact = false,
}: ClinicalSketchPadProps) {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);

  const [color, setColor] = useState('#23272A');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize crisp white canvas buffer scaled for display clarity
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 900;
    const height = 420;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  const getCanvasPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStackRef.current.push(snapshot);
      if (undoStackRef.current.length > 20) {
        undoStackRef.current.shift();
      }
      setCanUndo(true);
    } catch {
      // Ignore if memory limit reached
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    pushUndoSnapshot();

    const point = getCanvasPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = point;

    ctx.beginPath();
    ctx.fillStyle = isEraser ? '#FFFFFF' : color;
    const radius = (isEraser ? brushSize * 3 : brushSize) / 2;
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (!isEraser) {
      setHasInk(true);
    }
    setErrorMsg(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const point = getCanvasPoint(e);
    ctx.beginPath();
    ctx.strokeStyle = isEraser ? '#FFFFFF' : color;
    ctx.lineWidth = isEraser ? brushSize * 3 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    lastPointRef.current = point;
    if (!isEraser) {
      setHasInk(true);
    }
  };

  const endDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || undoStackRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const previous = undoStackRef.current.pop();
    if (previous) {
      ctx.putImageData(previous, 0, 0);
    }
    setCanUndo(undoStackRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushUndoSnapshot();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    setErrorMsg(null);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasInk) {
      setErrorMsg(
        isAr
          ? 'يرجى رسم التوضيح على اللوحة أولاً قبل الحفظ.'
          : 'Please draw something on the canvas before saving.'
      );
      return;
    }
    const imageDataUrl = canvas.toDataURL('image/png');
    onSave({
      title: title.trim() || (isAr ? 'رسم توضيحي طبي' : 'Clinical Illustration'),
      notes: notes.trim(),
      imageDataUrl,
    });
    // Reset pad after save
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    undoStackRef.current = [];
    setCanUndo(false);
    setHasInk(false);
    setTitle('');
    setNotes('');
    setErrorMsg(null);
  };

  return (
    <div className="rounded-xl border border-[#C7A9A4] bg-white p-4 sm:p-5 space-y-4 dark:border-[#7B5656] dark:bg-stone-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <PenTool className="h-4 w-4 text-[#6E4E4E] dark:text-[#DFB6AE]" />
          <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            {isAr ? 'لوحة الرسم التوضيحي باليد (بالماوس أو القلم / اللمس)' : 'Freehand Clinical Sketch Pad'}
          </h5>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Colors */}
          <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 dark:border-stone-700 dark:bg-stone-800">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                aria-label={c.label}
                onClick={() => {
                  setColor(c.value);
                  setIsEraser(false);
                }}
                className={`h-5 w-5 rounded-full border-2 transition-transform ${
                  !isEraser && color === c.value
                    ? 'scale-110 border-[#6E4E4E] ring-1 ring-stone-400'
                    : 'border-white dark:border-stone-700'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>

          {/* Brush sizes */}
          <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 dark:border-stone-700 dark:bg-stone-800">
            {BRUSH_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                title={`${sz}px`}
                onClick={() => setBrushSize(sz)}
                className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                  brushSize === sz
                    ? 'bg-[#6E4E4E] text-white'
                    : 'text-stone-600 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-700'
                }`}
              >
                <span
                  className="rounded-full bg-current"
                  style={{ width: Math.min(12, sz + 2), height: Math.min(12, sz + 2) }}
                />
              </button>
            ))}
          </div>

          {/* Eraser */}
          <button
            type="button"
            onClick={() => setIsEraser((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isEraser
                ? 'border-[#6E4E4E] bg-[#6E4E4E] text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>{isAr ? 'ممحاة' : 'Eraser'}</span>
          </button>

          {/* Undo */}
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>{isAr ? 'تراجع' : 'Undo'}</span>
          </button>

          {/* Clear */}
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isAr ? 'مسح' : 'Clear'}</span>
          </button>
        </div>
      </div>

      {/* Canvas Surface */}
      <div className="overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-white dark:border-stone-700">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrawing}
          onPointerCancel={endDrawing}
          className={`block w-full cursor-crosshair touch-none ${
            compact ? 'h-[200px] sm:h-[230px]' : 'h-[260px] sm:h-[320px]'
          }`}
        />
      </div>

      {errorMsg && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {errorMsg}
        </p>
      )}

      {/* Title, Notes & Save */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            isAr ? 'عنوان الرسم التوضيحي (مثال: شكل الرحم / موضع الكيس)' : 'Sketch title (e.g., Uterus / Cyst location)'
          }
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={isAr ? 'ملاحظات إضافية على الرسمة (اختياري)' : 'Notes (optional)'}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300"
          >
            {isAr ? 'إغلاق اللوحة' : 'Close Pad'}
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E4E4E] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A3E3E]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>
            {saveButtonLabel ||
              (isAr ? 'حفظ الرسمة داخل سجل المريضة' : 'Save Sketch to Record')}
          </span>
        </button>
      </div>
    </div>
  );
}
