import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import ListingPhoto from './ListingPhoto';

export default function GalleryModal() {
  const { activeModal, closeModal, modalData } = useApp();
  const [currentIndex, setCurrentIndex] = useState(() => modalData?.initialIndex ?? 0);
  const dialogRef = useRef(null);
  const thumbnailsRef = useRef(null);

  useEffect(() => {
    const trigger = document.activeElement;
    dialogRef.current?.focus({ preventScroll: true });
    return () => trigger?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    thumbnailsRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [currentIndex]);

  if (activeModal !== 'gallery' || !modalData) return null;

  const { images = [], kosName = 'Foto Kos' } = modalData;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    } else if (images.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      if (event.key === 'ArrowLeft') handlePrev();
      else handleNext();
    }
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={`Galeri ${kosName}`} tabIndex={-1} onKeyDown={handleKeyDown} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm outline-none animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[90dvh] flex flex-col justify-between">
        {/* Top Header */}
        <div className="flex items-center justify-between text-white p-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#CCFBF1]" />
            <span className="font-semibold text-[15px]">{kosName}</span>
            <span className="text-white/75 text-[13px]" aria-live="polite">
              ({currentIndex + 1} dari {images.length} foto)
            </span>
          </div>
          <button
            onClick={closeModal}
            className="p-2 text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            aria-label="Tutup galeri"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Main Image Display */}
        <div className="relative flex-1 flex items-center justify-center overflow-hidden my-2">
          {images.length > 0 ? (
            <ListingPhoto
              src={images[currentIndex]}
              alt={`${kosName} foto ${currentIndex + 1}`}
              className="max-h-full max-w-full object-contain rounded-[8px]"
            />
          ) : (
            <div className="text-[#52525B]">Tidak ada foto tersedia</div>
          )}

          {images.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors cursor-pointer"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={handleNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors cursor-pointer"
                aria-label="Foto selanjutnya"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails Strip */}
        {images.length > 1 && (
          <div ref={thumbnailsRef} className="flex w-full gap-2 p-2 overflow-x-auto">
            {images.map((img, idx) => (
              <button
                key={idx}
                aria-label={`Buka foto ${idx + 1}`}
                aria-current={currentIndex === idx ? 'true' : undefined}
                onClick={() => setCurrentIndex(idx)}
                className={`relative w-16 h-12 rounded-[6px] overflow-hidden flex-shrink-0 border-2 transition-all cursor-pointer ${
                  currentIndex === idx ? 'border-[#0F766E] scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <ListingPhoto src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
