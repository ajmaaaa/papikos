import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({ id, label = 'kata sandi', className = '', disabled, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? Eye : EyeOff;

  return (
    <div className="relative">
      <input
        {...inputProps}
        id={id}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        spellCheck={false}
        autoCapitalize="none"
        className={`${className} pr-11`}
      />
      <button
        type="button"
        disabled={disabled}
        aria-controls={id}
        aria-label={`${visible ? 'Sembunyikan' : 'Tampilkan'} ${label}`}
        onClick={() => setVisible(value => !value)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-[#52525B] hover:text-[#18181B] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0F766E] disabled:opacity-50"
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
