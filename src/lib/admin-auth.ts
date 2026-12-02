import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "hirebinge_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AdminSessionPayload {
  email: string;
  exp: number;
}

function getAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || "").trim();
  const password = (process.env.ADMIN_PASSWORD || "").replace(/\r$/, "");
  const secret = (process.env.ADMIN_SESSION_SECRET || "").trim();
  return { email, password, secret };
}

export function isAdminEnvConfigured(): boolean {
  const { email, password, secret } = getAdminConfig();
  return Boolean(
    email &&
      password &&
      secret &&
      secret !== "replace-with-a-long-random-hex-secret"
  );
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

export function verifyAdminCredentials(emailInput: string, passwordInput: string): boolean {
  if (!isAdminEnvConfigured()) return false;
  const { email, password } = getAdminConfig();
  const normalizedInputEmail = emailInput.trim().toLowerCase();
  const normalizedEnvEmail = email.toLowerCase();
  const envPasswordTrimmed = password.trim();
  const passwordMatches =
    safeEqual(passwordInput, password) ||
    (password === envPasswordTrimmed && safeEqual(passwordInput.trim(), password));
  return (
    safeEqual(normalizedInputEmail, normalizedEnvEmail) && passwordMatches
  );
}

export function createSessionToken(email: string): string {
  const { secret } = getAdminConfig();
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured in .env");
  }
  const payload: AdminSessionPayload = {
    email,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): AdminSessionPayload | null {
  if (!isAdminEnvConfigured() || !token) return null;
  const { secret } = getAdminConfig();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSignature] = parts;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!safeEqual(providedSignature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!parsed || typeof parsed.email !== "string" || typeof parsed.exp !== "number") {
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

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getAdminCookieOptions(isHttps = false) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isHttps,
    maxAge: SESSION_TTL_MS / 1000,
  };
}
