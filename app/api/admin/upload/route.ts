import { NextRequest, NextResponse } from "next/server";
import { r2Configured, uploadToR2, deleteFromR2, keyFromUrl } from "@/lib/r2";
import { apiError } from "@/lib/apiError";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_SIZE = 8 * 1024 * 1024;

export async function POST(req: NextRequest) {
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
    const ext = file.type.split("/")[1];
    const key = `products/${slot}-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const url = await uploadToR2(key, buffer, file.type);

    return NextResponse.json({ url });
  } catch (err) {
    return apiError(err, "Upload failed");
  }
}

export async function DELETE(req: NextRequest) {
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
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete image");
  }
}
