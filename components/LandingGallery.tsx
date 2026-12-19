"use client";

import { useEffect, useRef, useState } from "react";
import { useColorPhoto } from "@/components/ColorPhotoProvider";
import { ProductImage } from "@/components/ProductImage";

// Auto-advance cadence, and how long to hold after the user interacts
// (swipe / arrow / thumbnail tap) before the slideshow resumes.
const AUTOPLAY_MS = 3000;
const RESUME_AFTER_INTERACTION_MS = 7000;

/**
 * Landing-page product gallery. A single image renders exactly as before
 * (plain, static). Two or more images become an auto-advancing slideshow that
 * loops: it also supports drag / swipe left-right, dot indicators, and arrow
 * buttons on larger screens. Auto-advance pauses while dragging and for a
 * short while after any manual navigation, and also while the tab is hidden.
 *
 * Swipe is implemented with Pointer Events (covers touch + mouse + pen in
 * one handler set) rather than a carousel library, matching how
 * `HeroCarousel` already does a transform-based track without a dependency.
 */
export function LandingGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const count = images.length;

  // A colour was chosen: show its photo.
  const { photo } = useColorPhoto();
  const [shown, setShown] = useState(photo);
  if (photo !== shown) {
    setShown(photo);
    const i = photo ? images.indexOf(photo.url) : -1;
    if (i >= 0) setIndex(i);
  }
  // While > Date.now(), auto-advance is suspended (set on manual interaction).
  const pausedUntil = useRef(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const dragDeltaPx = useRef(0);
  const [dragOffsetPct, setDragOffsetPct] = useState(0);
  // Mirrors isDragging.current, but as state so the transition class can
  // react to it during render (reading a ref's value during render is not
  // allowed since it doesn't trigger a re-render).
  const [isDraggingUi, setIsDraggingUi] = useState(false);

  // Auto-advance. The interval ticks every second and only moves the slide
  // when not paused, so a manual interaction can push `pausedUntil` forward
  // without needing to tear down and recreate the timer.
  useEffect(() => {
    if (count < 2 || photo) return; // stay on the chosen colour
    const id = setInterval(() => {
      if (document.hidden) return;
      if (Date.now() < pausedUntil.current) return;
      setIndex((i) => (i + 1) % count);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [count, photo]);

  if (count === 0) return null;

  if (count === 1) {
    return (
      <div className="relative mt-5 aspect-square overflow-hidden border border-hairline bg-placeholder">
        <ProductImage src={images[0]} alt={alt} label="প্রোডাক্ট" full />
      </div>
    );
  }

  // Wrap around so the slideshow (and the arrows) loop seamlessly.
  function wrapIndex(i: number) {
    return ((i % count) + count) % count;
  }

  // Manual navigation: move, and hold auto-advance off for a beat.
  function goTo(i: number) {
    setIndex(wrapIndex(i));
    pausedUntil.current = Date.now() + RESUME_AFTER_INTERACTION_MS;
  }

  function onPointerDown(e: React.PointerEvent) {
    isDragging.current = true;
    setIsDraggingUi(true);
    // Suspend auto-advance for the duration of the drag (extended on release).
    pausedUntil.current = Date.now() + RESUME_AFTER_INTERACTION_MS;
    startX.current = e.clientX;
    dragDeltaPx.current = 0;
    trackRef.current?.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!isDragging.current || !trackRef.current) return;
    dragDeltaPx.current = e.clientX - startX.current;
    const widthPx = trackRef.current.clientWidth || 1;
    setDragOffsetPct((dragDeltaPx.current / widthPx) * 100);
  }

  function endDrag() {
    if (!isDragging.current) return;
    isDragging.current = false;
    setIsDraggingUi(false);
    const widthPx = trackRef.current?.clientWidth || 1;
    const draggedFraction = dragDeltaPx.current / widthPx;
    // Swipe past ~18% of the slide width commits to the next/previous slide.
    if (draggedFraction < -0.18) goTo(index + 1);
    else if (draggedFraction > 0.18) goTo(index - 1);
    setDragOffsetPct(0);
    dragDeltaPx.current = 0;
  }

  const basePct = -index * 100;
  const offsetPct = basePct + dragOffsetPct;

  return (
    <div className="relative mt-5 select-none">
      <div
        className="relative aspect-square touch-pan-y overflow-hidden border border-hairline bg-placeholder"
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          ref={trackRef}
          className={`flex h-full ${isDraggingUi ? "" : "transition-transform duration-300 ease-out"}`}
          style={{ width: `${count * 100}%`, transform: `translateX(${offsetPct / count}%)` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          {images.map((src, i) => (
            <div key={src} className="relative h-full flex-none" style={{ width: `${100 / count}%` }}>
              <ProductImage src={src} alt={`${alt} ${i + 1}`} label="প্রোডাক্ট" full />
            </div>
          ))}
        </div>

        {/* Arrow buttons -- desktop/pointer devices only; touch users swipe. */}
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          aria-label="আগের ছবি"
          className="vs-desk vs-pressable absolute left-2.5 top-1/2 z-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-hairline bg-white/90 text-base text-ink"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          aria-label="পরের ছবি"
          className="vs-desk vs-pressable absolute right-2.5 top-1/2 z-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-hairline bg-white/90 text-base text-ink"
        >
          ›
        </button>

        <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-2 flex -translate-x-1/2 gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full transition-colors duration-200"
              style={{ background: i === index ? "#16181d" : "rgba(22,24,29,.28)" }}
            />
          ))}
        </div>
      </div>

      {/* Thumbnail strip -- tap to jump. Mirrors the old secondary-image row
          so the page doesn't lose that at-a-glance overview. */}
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`${i + 1} নম্বর ছবি দেখুন`}
            aria-current={i === index}
            className="relative aspect-square w-14 flex-none overflow-hidden border bg-placeholder transition-colors"
            style={{ borderColor: i === index ? "#16181d" : "#d6d7da" }}
          >
            <ProductImage src={src} alt={`${alt} thumbnail ${i + 1}`} label="" />
          </button>
        ))}
      </div>
    </div>
  );
}
