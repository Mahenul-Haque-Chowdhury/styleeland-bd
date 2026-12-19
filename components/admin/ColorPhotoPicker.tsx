"use client";

import Image from "next/image";
import type { ColorImages } from "@/lib/colorImages";
import { swatchFor } from "@/lib/swatch";
import { thumbUrl } from "@/lib/heroImage";

/** For each colour, tap the photo that shows it. Tap again to clear. */
export function ColorPhotoPicker({
  colors,
  images,
  value,
  onChange,
}: {
  colors: string[];
  images: string[];
  value: ColorImages;
  onChange: (next: ColorImages) => void;
}) {
  const names = [...new Set(colors)];
  if (names.length < 2) return null;

  return (
    <div className="mt-3 rounded-lg border border-[#e3e8ef] bg-[#f8fafc] p-3">
      <p className="m-0 text-[13px] font-bold text-[#0c2747]">
        Photo for each colour · <span className="bn">কোন কালারের কোন ছবি</span>
      </p>
      <p className="m-0 mt-0.5 text-xs text-[#4e5768]">
        {images.length > 0
          ? "Tap the photo that shows each colour. When a customer picks the colour, that photo opens."
          : "Add the product images first, then choose a photo for each colour here."}
      </p>
      {images.length > 0 && (
        <div className="mt-3 flex flex-col gap-3">
          {names.map((color) => {
            const chosen = Object.hasOwn(value, color) && images.includes(value[color]) ? value[color] : null;
            return (
              <div key={color} role="group" aria-label={`Photo for ${color}`}>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0c2747]">
                  <span aria-hidden className="h-4 w-4 rounded-full ring-1 ring-inset ring-black/10" style={{ background: swatchFor(color) ?? "#fff" }} />
                  {color}
                  {!chosen && <span className="font-normal text-[#b45309]">no photo chosen</span>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {images.map((url, i) => {
                    const on = url === chosen;
                    return (
                      <button
                        key={url}
                        type="button"
                        aria-pressed={on}
                        aria-label={`Photo ${i + 1}`}
                        onClick={() => {
                          const next = { ...value };
                          if (on) delete next[color];
                          else next[color] = url;
                          onChange(next);
                        }}
                        className={`relative h-14 w-14 overflow-hidden rounded-md border-2 bg-white ${
                          on ? "border-accent" : "border-[#e3e8ef] opacity-60 hover:opacity-100"
                        }`}
                      >
                        <Image src={thumbUrl(url)} alt="" fill sizes="56px" className="object-cover" />
                        {on && (
                          <span aria-hidden className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
