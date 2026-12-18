import { NextRequest, NextResponse } from "next/server";
import { r2Configured, uploadToR2, deleteFromR2, keyFromUrl } from "@/lib/r2";
import { apiError } from "@/lib/apiError";
import { optimizeUpload, variantUrls } from "@/lib/imageOptimize";
import { guard } from "@/lib/adminSession";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_SIZE = 8 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  if (!r2Configured()) {
    return NextResponse.json({ error: "R2 is not configured. Set R2_* environment variables." }, { status: 500 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload request" }, { status: 400 });
  }

  const file = formData.get("file");
  const slot = formData.get("slot");

  if (!(file instanceof File) || typeof slot !== "string" || !slot) {
    return NextResponse.json({ error: "Missing file or slot" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large, max 8MB" }, { status: 400 });
  }

  try {
    // Resized + re-encoded to WebP here (Next's optimiser is off), so the
    // storefront downloads a small file. Hero uploads also get a phone crop.
    const safeSlot = slot.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80);
    const stem = `products/${safeSlot}-${Date.now()}`;
    const variants = await optimizeUpload(Buffer.from(await file.arrayBuffer()), safeSlot);

    const urls = await Promise.all(variants.map((v) => uploadToR2(`${stem}${v.suffix}.webp`, v.buffer, "image/webp")));

    return NextResponse.json({ url: urls[0], bytes: variants.map((v) => v.buffer.length) });
  } catch (err) {
    return apiError(err, "Upload failed");
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  if (!r2Configured()) {
    return NextResponse.json({ error: "R2 is not configured." }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { url } = body;
  const key = typeof url === "string" ? keyFromUrl(url) : null;
  if (!key) {
    return NextResponse.json({ error: "Invalid or unrecognized URL" }, { status: 400 });
  }

  try {
    await deleteFromR2(key);
    // Size variants (phone crop, card thumbnail) stored next to the upload.
    for (const v of variantUrls(url as string)) {
      const k = keyFromUrl(v);
      if (k) await deleteFromR2(k).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete image");
  }
}
