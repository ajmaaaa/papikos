import React, { useEffect, useState } from 'react';

const sizes = {
  xs: 'h-8 w-8 text-[11px]',
  sm: 'h-9 w-9 text-[12px]',
  md: 'h-14 w-14 text-[16px]',
  lg: 'h-20 w-20 text-[20px]',
};

function initialsFor(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Avatar with a real photo when a private same-origin URL exists, otherwise
 * initials. It never falls back to a stock image or a remote placeholder.
 */
export default function UserAvatar({
  user,
  name,
  size = 'md',
  className = '',
  ...rest
}) {
  const label = user?.name || name || '';
  const src = user?.avatar || null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <span
      {...rest}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E4E4E7] bg-[#F4F4F5] font-bold text-[#3F3F46] select-none ${
        sizes[size] || sizes.md
      } ${className}`}
    >
      <span aria-hidden="true">{initialsFor(label)}</span>
      {src && !failed && (
        <img
          src={src}
          alt=""
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </span>
  );
}
