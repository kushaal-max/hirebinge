import crypto from "node:crypto";
import { cookies } from "next/headers";

export const PORTAL_COOKIE_NAME = "hirebinge_portal_session";
const PORTAL_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };

export type PortalAccountType = "company" | "candidate";

export interface PortalSessionPayload {
  credentialId: string;
  email: string;
  accountType: PortalAccountType;
  displayName: string;
  companyId: string | null;
  companyName: string | null;
  applicationId: string | null;
  issuedAt: number;
  exp: number;
}

function getPortalSecret(): string {
  return (
    process.env.PORTAL_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    ""
  ).trim();
}

export function isPortalSecretConfigured(): boolean {
  const secret = getPortalSecret();
  return Boolean(secret && secret !== "replace-with-a-long-random-hex-secret");
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long for security.";
  }
  if (password.length > 128) {
    return "Password must be under 128 characters.";
  }
  return null;
}

export function hashPortalPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(plainPassword, salt, 64, SCRYPT_PARAMS)
    .toString("hex");
  return `scrypt16k:${salt}:${derived}`;
}

export function verifyPortalPassword(
  plainPassword: string,
  storedHash: string
): boolean {
  if (
    !plainPassword ||
    !storedHash ||
    (!storedHash.startsWith("scrypt16k:") && !storedHash.startsWith("scrypt:"))
  ) {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(plainPassword, salt, 64, SCRYPT_PARAMS);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateReadablePassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%";
  const all = upper + lower + digits;
  const bytes = crypto.randomBytes(12);

  // Guarantee mixed character classes for strong default passwords
  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < 10; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  return `HB-${chars.slice(0, 5).join("")}-${chars.slice(5).join("")}`;
}

export function createPortalSessionToken(
  payload: Omit<PortalSessionPayload, "exp" | "issuedAt">
): string {
  const secret = getPortalSecret();
  if (!secret) {
    throw new Error(
      "PORTAL_SESSION_SECRET or ADMIN_SESSION_SECRET is not configured in .env"
    );
  }
  const now = Date.now();
  const fullPayload: PortalSessionPayload = {
    ...payload,
    issuedAt: now,
    exp: now + PORTAL_SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(
    JSON.stringify(fullPayload),
    "utf8"
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifyPortalSessionToken(
  token: string
): PortalSessionPayload | null {
  const secret = getPortalSecret();
  if (!secret || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSignature] = parts;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!safeEqualText(providedSignature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as PortalSessionPayload;
    if (
      !parsed ||
      typeof parsed.credentialId !== "string" ||
      typeof parsed.email !== "string" ||
      (parsed.accountType !== "company" && parsed.accountType !== "candidate") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getPortalSession(): Promise<PortalSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PORTAL_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyPortalSessionToken(token);
}

export function isSessionInvalidatedByPasswordReset(
  session: PortalSessionPayload,
  passwordChangedAt?: Date | string | null
): boolean {
  if (!passwordChangedAt) return false;
  const changedMs =
    passwordChangedAt instanceof Date
      ? passwordChangedAt.getTime()
      : new Date(passwordChangedAt).getTime();
  if (!Number.isFinite(changedMs)) return false;
  return (session.issuedAt || 0) < changedMs - 1000;
}

export function getPortalCookieOptions(isHttps = false) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isHttps,
    maxAge: PORTAL_SESSION_TTL_MS / 1000,
  };
}
