import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const icons = { success: CheckCircle2, warning: AlertTriangle, danger: AlertCircle, info: Info };

export default function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[60] flex flex-col gap-2 md:left-auto md:right-5 md:bottom-5 md:w-[360px]">
      {toasts.map((toast) => {
        const type = toast.type || 'info';
        const Icon = icons[type] ?? Info;
        const title = toast.title === 'PAPIKOS' && toast.message ? null : toast.title;

        return (
          <div
            key={toast.id}
            data-testid={`toast-${type}`}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5 text-[#18181B] shadow-md"
            role={type === 'danger' ? 'alert' : 'status'}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]" aria-hidden="true" />
            <div className="min-w-0 flex-1 text-[13px] leading-snug">
              {title && <p className="font-semibold">{title}</p>}
              {toast.message && <p className={title ? 'mt-0.5 text-[#52525B]' : ''}>{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="-mr-1 -mt-1 shrink-0 rounded-[6px] p-1 text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#CCFBF1] cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
