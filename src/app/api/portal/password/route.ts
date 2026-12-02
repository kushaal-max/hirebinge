import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getMongoDatabase, MongoConfigError } from "@/lib/mongodb";
import {
  getPortalSession,
  hashPortalPassword,
  validatePasswordStrength,
  verifyPortalPassword,
} from "@/lib/portal-auth";

export async function POST(request: NextRequest) {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword.trim() : "";

    const strengthError = validatePasswordStrength(newPassword);
    if (!currentPassword || strengthError) {
      return NextResponse.json(
        {
          ok: false,
          error: strengthError || "Enter your current password and a strong new password.",
        },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const credsCol = db.collection("portal_credentials");
    const cred = ObjectId.isValid(session.credentialId)
      ? await credsCol.findOne({ _id: new ObjectId(session.credentialId) })
      : await credsCol.findOne({ email: session.email });

    if (!cred || !verifyPortalPassword(currentPassword, String(cred.passwordHash || ""))) {
      return NextResponse.json(
        { ok: false, error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const now = new Date();
    await credsCol.updateOne(
      { _id: cred._id },
      {
        $set: {
          passwordHash: hashPortalPassword(newPassword),
          passwordChangedAt: now,
          updatedAt: now,
        },
      }
    );

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/portal/password:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update password." },
      { status: 500 }
    );
  }
}
