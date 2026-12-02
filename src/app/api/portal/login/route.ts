import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminCookieOptions,
  isAdminEnvConfigured,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";
import {
  createPortalSessionToken,
  getPortalCookieOptions,
  isPortalSecretConfigured,
  PORTAL_COOKIE_NAME,
  PortalAccountType,
  verifyPortalPassword,
} from "@/lib/portal-auth";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientKey,
  recordFailedLogin,
} from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  if (!isPortalSecretConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "PORTAL_SESSION_SECRET or ADMIN_SESSION_SECRET is missing in .env.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const email = sanitizeText(body.email, 160).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: "Please enter both email and password." },
        { status: 400 }
      );
    }

    const rateKey = getClientKey(request, "portal_login", email);
    const limit = checkLoginRateLimit(rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many failed attempts. Please wait ${limit.retryAfterSeconds}s and retry.`,
        },
        { status: 429 }
      );
    }

    const adminEmailEnv = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (isAdminEnvConfigured() && email === adminEmailEnv) {
      if (verifyAdminCredentials(email, password)) {
        clearLoginRateLimit(rateKey);
        const forwardedProto = request.headers.get("x-forwarded-proto");
        const isHttps =
          forwardedProto === "https" || request.url.startsWith("https://");
        const adminToken = createSessionToken(email);
        const response = NextResponse.json({
          ok: true,
          accountType: "admin",
          email,
          redirectTo: "/admin",
        });
        response.cookies.set(
          ADMIN_COOKIE_NAME,
          adminToken,
          getAdminCookieOptions(isHttps)
        );
        return response;
      }
    }

    const db = await getMongoDatabase();
    const credsCol = db.collection("portal_credentials");
    const cred = await credsCol.findOne({ email });

    if (!cred || !verifyPortalPassword(password, String(cred.passwordHash || ""))) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          ok: false,
          error:
            adminEmailEnv && email === adminEmailEnv
              ? "Invalid Admin password. Check ADMIN_PASSWORD in .env or sign in on /admin."
              : "Invalid portal email or password.",
        },
        { status: 401 }
      );
    }

    clearLoginRateLimit(rateKey);

    if (cred.status !== "active") {
      return NextResponse.json(
        {
          ok: false,
          error: `This portal credential is currently ${cred.status}. Please contact hirebinge admin.`,
        },
        { status: 403 }
      );
    }

    const accountType: PortalAccountType =
      cred.accountType === "candidate" ? "candidate" : "company";

    let companyId = cred.companyId ? String(cred.companyId) : null;
    let companyName = cred.companyName ? String(cred.companyName) : null;

    if (accountType === "company" && !companyId) {
      const comp = await db.collection("companies").findOne({ email });
      if (comp) {
        companyId = comp._id.toString();
        companyName = String(comp.name || companyName || cred.displayName);
      }
    }

    let applicationId = cred.applicationId ? String(cred.applicationId) : null;
    if (accountType === "candidate" && !applicationId) {
      const appDoc = await db
        .collection("individual_applications")
        .findOne({ email });
      if (appDoc) {
        applicationId = appDoc._id.toString();
      }
    }

    await credsCol.updateOne(
      { _id: new ObjectId(cred._id) },
      { $set: { lastLoginAt: new Date(), companyId, companyName, applicationId } }
    );

    const token = createPortalSessionToken({
      credentialId: cred._id.toString(),
      email,
      accountType,
      displayName: String(cred.displayName || companyName || email),
      companyId,
      companyName,
      applicationId,
    });

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || request.url.startsWith("https://");

    const response = NextResponse.json({
      ok: true,
      accountType,
      email,
      displayName: String(cred.displayName || companyName || email),
    });
    response.cookies.set(
      PORTAL_COOKIE_NAME,
      token,
      getPortalCookieOptions(isHttps)
    );
    return response;
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/portal/login:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
