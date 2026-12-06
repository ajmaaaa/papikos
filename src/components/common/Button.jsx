import React from 'react';
import { useApp } from '../../context/AppContext';

/**
 * Komponen Button sesuai DESIGN.md §7.1
 * Varian: 'primary' | 'secondary' | 'ghost' | 'danger'
 * Radius: 8px (--radius-sm)
 * Tinggi minimum: 44px
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  fullWidth = false,
  testId,
}) {
  const { busy } = useApp();
  const sizeStyles = {
    sm: 'h-9 px-3 text-[13px]',
    md: 'min-h-[44px] px-5 py-2.5 text-[15px]',
    lg: 'min-h-[48px] px-6 py-3 text-[16px]',
  };

  const variantStyles = {
    primary:
      'bg-[#0F766E] text-white hover:bg-[#0B5C56] active:bg-[#084D48] disabled:bg-[#E4E4E7] disabled:text-[#52525B]',
    secondary:
      'border border-[#E4E4E7] text-[#18181B] bg-transparent hover:border-[#A1A1AA] active:bg-[#F4F4F5] disabled:border-[#E4E4E7] disabled:text-[#52525B]',
    ghost:
      'text-[#0F766E] bg-transparent hover:bg-[#F0FDFA] active:bg-[#CCFBF1] disabled:text-[#52525B]',
    danger:
      'bg-[#B91C1C] text-white hover:bg-[#991B1B] active:bg-[#7F1D1D] disabled:bg-[#E4E4E7] disabled:text-[#52525B]',
  };

  return (
    <button
      type={type}
      data-testid={testId}
      disabled={disabled || busy}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-[8px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#CCFBF1] focus:ring-offset-1 disabled:cursor-not-allowed cursor-pointer ${
        sizeStyles[size] || sizeStyles.md
      } ${variantStyles[variant] || variantStyles.primary} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 flex-shrink-0" />}
      <span>{children}</span>
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 flex-shrink-0" />}
    </button>
  );
}
