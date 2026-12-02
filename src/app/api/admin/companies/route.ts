import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getMongoDatabase,
  isValidEmail,
  MongoConfigError,
  sanitizeText,
} from "@/lib/mongodb";
import {
  generateReadablePassword,
  hashPortalPassword,
  validatePasswordStrength,
} from "@/lib/portal-auth";

function makeCode(name: string): string {
  const cleaned = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 12);
  return cleaned || `COMP-${Date.now().toString().slice(-4)}`;
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in as admin." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const name = sanitizeText(body.name, 160);
    const code = sanitizeText(body.code, 40).toUpperCase() || makeCode(name);
    const contactName = sanitizeText(body.contactName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const website = sanitizeText(body.website, 200);
    const industry = sanitizeText(body.industry, 80);
    const planTier = body.planTier === "paid" ? "paid" : "free";
    const paymentStatus =
      body.paymentStatus === "paid"
        ? "paid"
        : body.paymentStatus === "pending"
        ? "pending"
        : planTier === "paid"
        ? "paid"
        : "unpaid";
    const planAmount = Number(body.planAmount) || 0;
    const notes = sanitizeText(body.notes, 1000);

    const issueCredential = body.issueCredential !== false;
    const portalPassword =
      typeof body.portalPassword === "string" ? body.portalPassword.trim() : "";

    if (!name || !email) {
      return NextResponse.json(
        { ok: false, error: "Company name and email are required." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }
    if (portalPassword) {
      const strengthErr = validatePasswordStrength(portalPassword);
      if (strengthErr) {
        return NextResponse.json({ ok: false, error: strengthErr }, { status: 400 });
      }
    }

    const db = await getMongoDatabase();
    const companiesCol = db.collection("companies");

    const existing = await companiesCol.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "A company account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date();
    const doc = {
      name,
      code,
      contactName: contactName || name,
      email,
      phone,
      website,
      industry,
      planTier,
      paymentStatus,
      planAmount,
      paidAt: paymentStatus === "paid" ? now : null,
      notes,
      createdBy: session.email,
      createdAt: now,
      updatedAt: now,
    };

    const result = await companiesCol.insertOne(doc);
    const newCompanyId = result.insertedId.toString();

    // Link any existing company_requests matching email or company name
    await db.collection("company_requests").updateMany(
      {
        $or: [
          { email },
          {
            companyName: {
              $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
              $options: "i",
            },
          },
        ],
      },
      { $set: { companyId: newCompanyId } }
    );

    let credentialIssued: {
      id: string;
      email: string;
      accountType: "company";
      displayName: string;
      plaintextPassword: string;
    } | null = null;

    if (issueCredential || portalPassword) {
      const plaintextPassword = portalPassword || generateReadablePassword();
      const passwordHash = hashPortalPassword(plaintextPassword);
      const credsCol = db.collection("portal_credentials");
      const existingCred = await credsCol.findOne({ email });

      if (existingCred) {
        await credsCol.updateOne(
          { _id: existingCred._id },
          {
            $set: {
              accountType: "company",
              displayName: name,
              companyId: newCompanyId,
              companyName: name,
              passwordHash,
              passwordChangedAt: now,
              status: "active",
              sentStatus: "not_sent",
              updatedAt: now,
              issuedBy: session.email,
            },
          }
        );
        credentialIssued = {
          id: existingCred._id.toString(),
          email,
          accountType: "company",
          displayName: name,
          plaintextPassword,
        };
      } else {
        const credRes = await credsCol.insertOne({
          accountType: "company",
          email,
          displayName: name,
          companyId: newCompanyId,
          companyName: name,
          applicationId: null,
          passwordHash,
          passwordChangedAt: now,
          status: "active",
          sentStatus: "not_sent",
          sentAt: null,
          sentChannel: "manual",
          lastLoginAt: null,
          issuedBy: session.email,
          createdAt: now,
          updatedAt: now,
        });
        credentialIssued = {
          id: credRes.insertedId.toString(),
          email,
          accountType: "company",
          displayName: name,
          plaintextPassword,
        };
      }
    }

    return NextResponse.json(
      {
        ok: true,
        id: newCompanyId,
        credentialIssued,
        message: credentialIssued
          ? `Company "${name}" created with encrypted login credential!`
          : `Company "${name}" created.`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/admin/companies:", error);
    return NextResponse.json(
      { ok: false, error: "Could not create company." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in as admin." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const id = sanitizeText(body.id, 60);
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ ok: false, error: "Invalid company ID." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updatedAt: new Date(),
      updatedBy: session.email,
    };

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = sanitizeText(body.name, 160);
    }
    if (typeof body.contactName === "string") {
      updates.contactName = sanitizeText(body.contactName, 120);
    }
    if (typeof body.phone === "string") {
      updates.phone = sanitizeText(body.phone, 40);
    }
    if (typeof body.notes === "string") {
      updates.notes = sanitizeText(body.notes, 1000);
    }
    if (body.planTier === "paid" || body.planTier === "free") {
      updates.planTier = body.planTier;
    }
    if (
      body.paymentStatus === "paid" ||
      body.paymentStatus === "pending" ||
      body.paymentStatus === "unpaid"
    ) {
      updates.paymentStatus = body.paymentStatus;
      updates.planTier = body.paymentStatus === "paid" ? "paid" : updates.planTier || "free";
      updates.paidAt = body.paymentStatus === "paid" ? new Date() : null;
    }
    if (body.planAmount !== undefined) {
      const amount = Number(body.planAmount);
      if (Number.isFinite(amount) && amount >= 0) {
        updates.planAmount = amount;
      }
    }

    const db = await getMongoDatabase();
    const result = await db
      .collection("companies")
      .updateOne({ _id: new ObjectId(id) }, { $set: updates });

    if (result.matchedCount === 0) {
      return NextResponse.json({ ok: false, error: "Company not found." }, { status: 404 });
    }

    if (typeof updates.name === "string" && updates.name) {
      await Promise.all([
        db
          .collection("company_requests")
          .updateMany({ companyId: id }, { $set: { companyName: updates.name } }),
        db
          .collection("portal_credentials")
          .updateMany({ companyId: id }, { $set: { companyName: updates.name } }),
        db
          .collection("requirement_applications")
          .updateMany({ companyId: id }, { $set: { companyName: updates.name } }),
      ]);
    }

    return NextResponse.json({ ok: true, message: "Company updated." });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in PATCH /api/admin/companies:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update company." },
      { status: 500 }
    );
  }
}
