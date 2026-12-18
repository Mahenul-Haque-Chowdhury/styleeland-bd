import { createHmac, timingSafeEqual } from "crypto";
import { parseAccess, type Access } from "./adminAccess";

const COOKIE_NAME = "ml_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MANAGER_PREFIX = "m~";

/**
 * What a signed cookie says. For managers it also carries their access and a
 * version number; changing their access, password or status raises the version
 * in the database, so older cookies stop working (see lib/adminSession.ts).
 */
export type Session = { role: "owner" } | { role: "manager"; id: string; version: number; access: Access };

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET env var is not set");
  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function createSessionToken() {
  const payload = `${Date.now() + SESSION_TTL_MS}`;
  return `${payload}.${sign(payload)}`;
}

export function createManagerToken(manager: { id: string; version: number; access: Access }) {
  const data = { id: manager.id, v: manager.version, a: manager.access, e: Date.now() + SESSION_TTL_MS };
  const payload = MANAGER_PREFIX + Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined | null): Session | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(sign(payload));
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  const live = (expires: unknown) => typeof expires === "number" && Number.isFinite(expires) && Date.now() <= expires;

  if (payload.startsWith(MANAGER_PREFIX)) {
    try {
      const data = JSON.parse(Buffer.from(payload.slice(MANAGER_PREFIX.length), "base64url").toString("utf8"));
      if (!live(data.e) || typeof data.id !== "string" || typeof data.v !== "number") return null;
      return { role: "manager", id: data.id, version: data.v, access: parseAccess(data.a) };
    } catch {
      return null;
    }
  }

  return live(Number(payload)) ? { role: "owner" } : null;
}

export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD env var is not set");
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export { COOKIE_NAME };
