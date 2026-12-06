import React from 'react';

/**
 * Logo Google berwarna resmi, murni dekoratif.
 * Ikon hanya pendamping teks tombol sehingga aman disembunyikan dari pembaca layar.
 */
export function GoogleIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Pemisah visual antara metode email/kata sandi dan metode Google. */
export function AuthMethodDivider({ label = 'atau' }) {
  return (
    <div className="flex items-center gap-3" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-[#E4E4E7]" />
      <span className="text-[12px] font-medium uppercase tracking-wide text-[#71717A]">{label}</span>
      <span className="h-px flex-1 bg-[#E4E4E7]" />
    </div>
  );
}

/**
 * Tombol autentikasi Google yang dapat dipakai ulang pada modal masuk dan daftar.
 * Tombol ini sengaja bukan submit form: alur Google tidak membutuhkan isian apa pun.
 */
export default function GoogleButton({
  children = 'Lanjutkan dengan Google',
  onClick,
  disabled = false,
  type = 'button',
  fullWidth = true,
  className = '',
  testId = 'google-auth-button',
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-[8px] border border-[#D4D4D8] bg-white px-5 py-2.5 text-[15px] font-medium text-[#18181B] shadow-sm transition-colors hover:border-[#A1A1AA] hover:bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#CCFBF1] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      <GoogleIcon />
      <span>{children}</span>
    </button>
  );
}
