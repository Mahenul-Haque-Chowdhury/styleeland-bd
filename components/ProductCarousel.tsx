"use client";

import { useState } from "react";
import Image from "next/image";
import { useColorPhoto } from "./ColorPhotoProvider";
import { ImagePlaceholder } from "./ImagePlaceholder";
import { thumbUrl } from "@/lib/heroImage";

export function ProductCarousel({ images, alt, offBadge }: { images: string[]; alt: string; offBadge?: string }) {
  const [index, setIndex] = useState(0);
  const hasImages = images.length > 0;
  const multi = images.length > 1;

  // A colour was chosen: show its photo.
  const { photo } = useColorPhoto();
  const [shown, setShown] = useState(photo);
  if (photo !== shown) {
    setShown(photo);
    const i = photo ? images.indexOf(photo.url) : -1;
    if (i >= 0) setIndex(i);
  }

  function go(next: number) {
    setIndex((next + images.length) % images.length);
  }

  return (
    <div className="flex flex-col gap-3 md:sticky md:top-24 md:self-start">
      <div className="flex gap-3">
        {/* Thumbnail rail -- vertical on desktop, hidden here on mobile (shown below) */}
        {multi && (
          <div className="hidden shrink-0 flex-col gap-2.5 md:flex">
            {images.map((src, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === index}
                className={`vs-pressable relative h-18 w-18 overflow-hidden rounded-md bg-white ring-2 transition-all ${i === index ? "ring-ink" : "ring-transparent opacity-70 hover:opacity-100"}`}
              >
                <Image src={thumbUrl(src)} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Main image. White letterbox so it blends into the image's own
            margins rather than showing a grey bar. */}
        <div className="relative aspect-square max-h-[76vh] flex-1 overflow-hidden rounded-md bg-white ring-1 ring-card-line">
          {hasImages ? (
            <Image
              key={index}
              src={images[index]}
              alt={alt}
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              className="vs-img-fade is-loaded object-contain"
              priority
            />
          ) : (
            <ImagePlaceholder label="Product photo" />
          )}

          {offBadge && (
            <span className="pointer-events-none absolute left-4 top-4 rounded-sm bg-sale px-3 py-1.5 text-[14px] font-bold leading-none text-white">
              {offBadge}
            </span>
          )}

          {multi && (
            <>
              <button
                onClick={() => go(index - 1)}
                aria-label="Previous image"
                className="group absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-card ring-1 ring-ink/10 text-ink backdrop-blur-sm transition-colors hover:bg-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:-translate-x-0.5">
                  <path d="M15 6 9 12l6 6" />
                </svg>
              </button>
              <button
                onClick={() => go(index + 1)}
                aria-label="Next image"
                className="group absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-card ring-1 ring-ink/10 text-ink backdrop-blur-sm transition-colors hover:bg-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
              <div className="absolute bottom-4 right-4 rounded bg-ink/80 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm text-paper tabular-nums">
                {index + 1} / {images.length}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Thumbnail rail -- horizontal, mobile only */}
      {multi && (
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:-mx-5 sm:px-5 md:hidden">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === index}
              className={`vs-pressable relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-white ring-2 transition-all ${i === index ? "ring-ink" : "ring-transparent opacity-70"}`}
            >
              <Image src={thumbUrl(src)} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
