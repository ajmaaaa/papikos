import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Komponen Modal sesuai DESIGN.md §7.8
 * Radius 16px (--radius-lg), Shadow --shadow-lg, padding 24px, overlay rgba(0,0,0,0.4)
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-[540px]',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        className={`relative w-full ${maxWidth} bg-white rounded-[16px] p-6 shadow-[0_12px_32px_rgba(0,0,0,0.12)] border border-[#E4E4E7] my-8 z-10 transition-all transform animate-in zoom-in-95 duration-200`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-5 pb-2">
          <div>
            <h3 className="text-[20px] font-bold text-[#18181B] leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[#3F3F46] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 -mr-1.5 -mt-1.5 text-[#3F3F46] hover:text-[#18181B] hover:bg-[#F4F4F5] rounded-[8px] transition-colors cursor-pointer"
            aria-label="Tutup jendela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {children}
        </div>
      </div>
    </div>
  );
}
