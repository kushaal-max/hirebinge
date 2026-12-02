import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getMongoDatabase } from "@/lib/mongodb";
import {
  getPortalSession,
  isSessionInvalidatedByPasswordReset,
} from "@/lib/portal-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ ok: true, authenticated: false, session: null });
  }

  if (ObjectId.isValid(session.credentialId)) {
    try {
      const db = await getMongoDatabase();
      const cred = await db
        .collection("portal_credentials")
        .findOne(
          { _id: new ObjectId(session.credentialId) },
          { projection: { status: 1, passwordChangedAt: 1 } }
        );
      if (
        !cred ||
        cred.status !== "active" ||
        isSessionInvalidatedByPasswordReset(session, cred.passwordChangedAt)
      ) {
        return NextResponse.json({ ok: true, authenticated: false, session: null });
      }
    } catch {
      // Keep cookie session if DB check transiently unavailable
    }
  }

  return NextResponse.json({
    ok: true,
    authenticated: true,
    session: {
      email: session.email,
      accountType: session.accountType,
      displayName: session.displayName,
      companyId: session.companyId,
      companyName: session.companyName,
    },
  });
}
