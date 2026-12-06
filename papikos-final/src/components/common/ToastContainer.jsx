import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

/**
 * Toast Container sesuai DESIGN.md §7.9
 * Muncul di atas-kanan, radius 8px, ikon monokrom, latar soft semantic
 */
export default function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const bgAndIcon = {
          success: {
            bg: 'bg-[#DCFCE7] text-[#166534]',
            border: 'border-[#BBF7D0]',
            icon: CheckCircle2,
          },
          warning: {
            bg: 'bg-[#FEF3C7] text-[#78350F]',
            border: 'border-[#FDE68A]',
            icon: AlertTriangle,
          },
          danger: {
            bg: 'bg-[#FEE2E2] text-[#B91C1C]',
            border: 'border-[#FECACA]',
            icon: AlertCircle,
          },
          info: {
            bg: 'bg-[#CCFBF1] text-[#0F766E]',
            border: 'border-[#99F6E4]',
            icon: Info,
          },
        }[toast.type || 'info'];

        const IconComponent = bgAndIcon.icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-[8px] border shadow-[0_4px_12px_rgba(0,0,0,0.08)] ${bgAndIcon.bg} ${bgAndIcon.border} animate-in slide-in-from-top-3 duration-200`}
            role="status"
          >
            <IconComponent className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-semibold leading-tight">
                {toast.title}
              </h4>
              <p className="mt-1 text-[13px] opacity-90 leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 -mr-1 -mt-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
