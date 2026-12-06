import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function ListingPhoto({ src, alt, className, loading }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) {
    return <div className={`${className} grid place-items-center bg-[#eef2ef] text-[#52525B]`}>
      <span className="flex items-center gap-2 text-xs"><ImageOff className="h-4 w-4" aria-hidden="true" /> Foto tidak tersedia</span>
    </div>;
  }
  return <img src={src} alt={alt} loading={loading} className={className} onError={() => setFailedSrc(src)} />;
}
