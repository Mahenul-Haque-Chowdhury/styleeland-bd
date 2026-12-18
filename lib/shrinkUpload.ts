// Vercel rejects request bodies over 4.5 MB before our upload route runs, but
// the admin accepts photos up to 8 MB. Shrink big ones in the browser first;
// the server resizes to 2400px or less anyway, so no visible quality is lost.
const SAFE_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 3000;

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((done) => canvas.toBlob(done, type, quality));
}

export async function shrinkUpload(file: File): Promise<File> {
  if (file.size <= SAFE_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // Browsers that can't encode WebP hand back a PNG, which may be too big;
    // JPEG is the last resort. blob.type always says what was really made.
    const attempts: [string, number][] = [["image/webp", 0.92], ["image/webp", 0.8], ["image/jpeg", 0.85]];
    for (const [type, quality] of attempts) {
      const blob = await encode(canvas, type, quality);
      if (blob && blob.size <= SAFE_BYTES) return new File([blob], file.name, { type: blob.type });
    }
  } finally {
    bitmap.close();
  }
  throw new Error("This image is too large. Please use one under 4 MB.");
}
