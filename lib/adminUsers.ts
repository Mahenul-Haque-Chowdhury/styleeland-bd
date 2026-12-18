import { parseAccess, type Access } from "./adminAccess";

export const MIN_PASSWORD = 8;

/** Never includes the password hash. */
export const publicFields = {
  id: true, name: true, username: true, access: true, active: true, lastLoginAt: true, createdAt: true,
} as const;

export type ManagerInput = { name?: string; username?: string; password?: string; access?: Access; active?: boolean };

/** Check what the Admins form sent. `creating` makes every main field required. */
export function readManagerInput(body: unknown, creating: boolean): { data: ManagerInput } | { error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const data: ManagerInput = {};

  if (creating || b.name !== undefined) {
    const name = typeof b.name === "string" ? b.name.trim() : "";
    if (!name || name.length > 60) return { error: "Enter the manager's name (up to 60 letters)." };
    data.name = name;
  }
  if (creating || b.username !== undefined) {
    const username = typeof b.username === "string" ? b.username.trim().toLowerCase() : "";
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      return { error: "Username must be 3 to 40 characters: English letters, numbers, dot, dash or underscore." };
    }
    data.username = username;
  }
  if (creating || b.password !== undefined) {
    const password = typeof b.password === "string" ? b.password : "";
    if (password.length < MIN_PASSWORD || password.length > 200) return { error: `Password must be at least ${MIN_PASSWORD} characters.` };
    data.password = password;
  }
  if (creating || b.access !== undefined) {
    const access = parseAccess(b.access);
    if (Object.keys(access).length === 0) return { error: "Choose at least one section this manager can open." };
    data.access = access;
  }
  if (b.active !== undefined) {
    if (typeof b.active !== "boolean") return { error: "Invalid status." };
    data.active = b.active;
  }
  if (Object.keys(data).length === 0) return { error: "Nothing to change." };
  return { data };
}

export const prismaCode = (err: unknown) => (err as { code?: string } | null)?.code;
