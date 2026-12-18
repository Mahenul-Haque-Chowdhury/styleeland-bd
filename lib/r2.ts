import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const r2Bucket = process.env.R2_BUCKET;
export const r2PublicUrl = process.env.R2_PUBLIC_URL;

export const r2 = new S3Client({
  region: "auto",
  endpoint: accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined,
  credentials:
    accessKeyId && secretAccessKey
      ? { accessKeyId, secretAccessKey }
      : undefined,
});

export function r2Configured(): boolean {
  return !!(accountId && accessKeyId && secretAccessKey && r2Bucket && r2PublicUrl);
}

export async function uploadToR2(key: string, body: Buffer, contentType: string): Promise<string> {
  await r2.send(
    new PutObjectCommand({
      Bucket: r2Bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      // Keys carry a timestamp, so a file never changes under its URL.
      CacheControl: "public, max-age=31536000, immutable",
    })
  );
  return `${r2PublicUrl}/${key}`;
}

export async function deleteFromR2(key: string): Promise<void> {
  await r2.send(new DeleteObjectCommand({ Bucket: r2Bucket, Key: key }));
}

export function keyFromUrl(url: string): string | null {
  if (!r2PublicUrl || !url.startsWith(r2PublicUrl)) return null;
  return url.slice(r2PublicUrl.length + 1);
}
