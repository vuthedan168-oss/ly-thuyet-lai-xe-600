import { useEffect } from 'react';
import { X, ZoomIn } from 'lucide-react';

interface FigureLightboxProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function FigureLightbox({ src, alt, onClose }: FigureLightboxProps) {
  useEffect(() => {
    if (!src) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Phóng to hình minh họa: ${alt}`}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-white p-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-4 px-1 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <ZoomIn className="h-3.5 w-3.5 text-teal-600" />
            {alt}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 transition hover:bg-slate-200"
            aria-label="Đóng phóng to hình"
          >
            <X className="h-4 w-4" />
            Đóng (Esc)
          </button>
        </div>
        <img
          src={src}
          alt={alt}
          className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain mx-auto"
        />
      </div>
    </div>
  );
}
