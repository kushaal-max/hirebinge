import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminCookieOptions,
  isAdminEnvConfigured,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientKey,
  recordFailedLogin,
} from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  if (!isAdminEnvConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: "ADMIN_ENV_NOT_CONFIGURED",
        error:
          "ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET must be set in .env.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email.trim() || !password) {
      return NextResponse.json(
        { ok: false, error: "Please enter both admin email and password." },
        { status: 400 }
      );
    }

    const rateKey = getClientKey(request, "admin_login", email.trim());
    const limit = checkLoginRateLimit(rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many failed login attempts. Try again in ${limit.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    if (!verifyAdminCredentials(email, password)) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        { ok: false, error: "Invalid admin credentials." },
        { status: 401 }
      );
    }

    clearLoginRateLimit(rateKey);

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || request.url.startsWith("https://");
    const token = createSessionToken(email.trim().toLowerCase());
    const response = NextResponse.json({
      ok: true,
      email: email.trim().toLowerCase(),
    });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      getAdminCookieOptions(isHttps)
    );
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
