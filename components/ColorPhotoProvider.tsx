"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ColorImages } from "@/lib/colorImages";

type ColorPhoto = {
  /** Photo of the last chosen colour; a new object on every choice. */
  photo: { url: string } | null;
  showColor: (color: string) => void;
};

const Context = createContext<ColorPhoto>({ photo: null, showColor: () => {} });

/** Links a page's colour picker to its photo gallery. */
export function ColorPhotoProvider({ colorImages, children }: { colorImages: ColorImages; children: React.ReactNode }) {
  const [photo, setPhoto] = useState<{ url: string } | null>(null);
  const value = useMemo(
    () => ({
      photo,
      showColor: (color: string) => setPhoto(Object.hasOwn(colorImages, color) ? { url: colorImages[color] } : null),
    }),
    [photo, colorImages]
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useColorPhoto = () => useContext(Context);
