// Which photo shows each colour of a product: { "Light Blue": "<image url>" }.
// Kept in SiteSetting (one JSON row per product) next to the product record.
export type ColorImages = Record<string, string>;

export const COLOR_IMAGES_PREFIX = "colorImages:";
export const colorImagesKey = (productId: string) => COLOR_IMAGES_PREFIX + productId;

export function parseColorImages(value: string | null | undefined): ColorImages {
  try {
    const data: unknown = JSON.parse(value || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter((e): e is [string, string] => typeof e[1] === "string"));
  } catch {
    return {};
  }
}

/** Keep only links between a colour and a photo the product still has. */
export function cleanColorImages(input: unknown, colors: string[], images: string[]): ColorImages {
  const map = parseColorImages(JSON.stringify(input ?? {}));
  return Object.fromEntries(colors.filter((c) => Object.hasOwn(map, c) && images.includes(map[c])).map((c) => [c, map[c]]));
}
