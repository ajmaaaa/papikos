import React from 'react';

/**
 * Komponen Badge sesuai DESIGN.md §7.3
 * Hanya 2 gaya: 'soft' (default) atau 'solid'
 * Warna: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
 * Tidak ada border berwarna beda dari bg (Checklist Anti-pattern #3)
 */
export default function Badge({
  children,
  variant = 'solid',
  color = 'neutral',
  icon: Icon,
  className = '',
}) {
  const isSolid = variant === 'solid';

  const colorStyles = {
    neutral: isSolid
      ? 'bg-[#27272A] text-white border border-transparent'
      : 'bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7]',
    accent: isSolid
      ? 'bg-[#0F766E] text-white border border-transparent'
      : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
    success: isSolid
      ? 'bg-[#15803D] text-white border border-transparent'
      : 'bg-[#F0FDF4] text-[#166534] border border-[#86EFAC]',
    warning: isSolid
      ? 'bg-[#B45309] text-white border border-transparent'
      : 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]',
    danger: isSolid
      ? 'bg-[#DC2626] text-white border border-transparent'
      : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-[11px] font-bold tracking-wide uppercase transition-colors shadow-xs ${
        colorStyles[color] || colorStyles.neutral
      } ${className}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5 flex-shrink-0" />}
      <span>{children}</span>
    </span>
  );
}
