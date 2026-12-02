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
    const accountType = body.accountType === "candidate" ? "candidate" : "company";
    const email = sanitizeText(body.email, 160).toLowerCase();
    const displayName = sanitizeText(body.displayName, 160);
    const companyId = sanitizeText(body.companyId, 60) || null;
    const companyName = sanitizeText(body.companyName, 160) || null;
    const applicationId = sanitizeText(body.applicationId, 60) || null;
    const customPassword =
      typeof body.customPassword === "string" ? body.customPassword.trim() : "";
    const markAsSent = body.markAsSent === true;
    const sentChannel = sanitizeText(body.sentChannel, 30) || "email";

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid login email for the credential." },
        { status: 400 }
      );
    }

    if (customPassword) {
      const strengthError = validatePasswordStrength(customPassword);
      if (strengthError) {
        return NextResponse.json({ ok: false, error: strengthError }, { status: 400 });
      }
    }

    const plaintextPassword = customPassword || generateReadablePassword();
    const passwordHash = hashPortalPassword(plaintextPassword);

    const db = await getMongoDatabase();
    const credsCol = db.collection("portal_credentials");
    const existing = await credsCol.findOne({ email });

    const now = new Date();
    if (existing) {
      // Reset & update existing credential with new salted scrypt hash
      await credsCol.updateOne(
        { _id: existing._id },
        {
          $set: {
            accountType,
            displayName: displayName || existing.displayName || email,
            companyId: companyId || existing.companyId || null,
            companyName: companyName || existing.companyName || null,
            applicationId: applicationId || existing.applicationId || null,
            passwordHash,
            passwordChangedAt: now,
            status: "active",
            sentStatus: markAsSent ? "sent" : "not_sent",
            sentAt: markAsSent ? now : null,
            sentChannel: markAsSent ? sentChannel : "manual",
            updatedAt: now,
            issuedBy: session.email,
          },
        }
      );

      return NextResponse.json({
        ok: true,
        id: existing._id.toString(),
        email,
        accountType,
        displayName: displayName || existing.displayName || email,
        plaintextPassword,
        message: "Existing credential password regenerated and ready to send.",
      });
    }

    const doc = {
      accountType,
      email,
      displayName: displayName || companyName || email,
      companyId,
      companyName,
      applicationId,
      passwordHash,
      passwordChangedAt: now,
      status: "active",
      sentStatus: markAsSent ? "sent" : "not_sent",
      sentAt: markAsSent ? now : null,
      sentChannel: markAsSent ? sentChannel : "manual",
      lastLoginAt: null,
      issuedBy: session.email,
      createdAt: now,
      updatedAt: now,
    };

    const result = await credsCol.insertOne(doc);

    return NextResponse.json(
      {
        ok: true,
        id: result.insertedId.toString(),
        email,
        accountType,
        displayName: doc.displayName,
        plaintextPassword,
        message: "Portal credential created and ready to send.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/admin/credentials:", error);
    return NextResponse.json(
      { ok: false, error: "Could not issue credential." },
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
    const action = sanitizeText(body.action, 40);

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { ok: false, error: "Invalid credential ID." },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const credsCol = db.collection("portal_credentials");
    const existing = await credsCol.findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Credential not found." },
        { status: 404 }
      );
    }

    const now = new Date();

    if (action === "reset_password") {
      const customPassword =
        typeof body.customPassword === "string" ? body.customPassword.trim() : "";
      if (customPassword) {
        const strengthError = validatePasswordStrength(customPassword);
        if (strengthError) {
          return NextResponse.json({ ok: false, error: strengthError }, { status: 400 });
        }
      }
      const plaintextPassword = customPassword || generateReadablePassword();
      const passwordHash = hashPortalPassword(plaintextPassword);

      await credsCol.updateOne(
        { _id: existing._id },
        {
          $set: {
            passwordHash,
            passwordChangedAt: now,
            status: "active",
            sentStatus: "not_sent",
            updatedAt: now,
          },
        }
      );

      return NextResponse.json({
        ok: true,
        email: existing.email,
        accountType: existing.accountType,
        displayName: existing.displayName,
        plaintextPassword,
        message: "Password reset! Copy or send the new credential below.",
      });
    }

    if (action === "mark_sent") {
      const sentChannel = sanitizeText(body.sentChannel, 30) || "email";
      await credsCol.updateOne(
        { _id: existing._id },
        {
          $set: {
            sentStatus: "sent",
            sentAt: now,
            sentChannel,
            updatedAt: now,
          },
        }
      );
      return NextResponse.json({
        ok: true,
        message: "Marked credential as sent.",
      });
    }

    if (action === "toggle_status") {
      const nextStatus =
        body.status === "suspended"
          ? "suspended"
          : body.status === "revoked"
          ? "revoked"
          : "active";
      await credsCol.updateOne(
        { _id: existing._id },
        { $set: { status: nextStatus, updatedAt: now } }
      );
      return NextResponse.json({
        ok: true,
        message: `Credential status set to ${nextStatus}.`,
      });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported credential action." },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in PATCH /api/admin/credentials:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update credential." },
      { status: 500 }
    );
  }
}
