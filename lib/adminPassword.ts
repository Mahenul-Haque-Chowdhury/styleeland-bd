import { randomBytes, scrypt, timingSafeEqual } from "crypto";

const KEY_LENGTH = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)))
  );
}

/** Manager passwords are stored only as a salted scrypt hash. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

/** Pass null for an unknown username: it takes just as long, so names can't be guessed by timing. */
export async function passwordMatches(password: string, stored: string | null): Promise<boolean> {
  const [salt, hash] = (stored ?? "").split(":");
  const expected = Buffer.from(hash ?? "", "hex");
  const actual = await derive(password, Buffer.from(salt || "00", "hex"));
  return expected.length === KEY_LENGTH && timingSafeEqual(actual, expected);
}
