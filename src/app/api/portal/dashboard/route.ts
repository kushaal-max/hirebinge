import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getMongoDatabase, MongoConfigError } from "@/lib/mongodb";
import {
  getPortalSession,
  isSessionInvalidatedByPasswordReset,
} from "@/lib/portal-auth";

export const dynamic = "force-dynamic";

function toIso(val: unknown): string | null {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string") return val;
  return null;
}

function serializeGeneric(doc: Record<string, unknown>): Record<string, unknown> {
  const { _id, passwordHash: _pw, createdAt, updatedAt, paidAt, sentAt, lastLoginAt, ...rest } = doc;
  return {
    id: _id ? String(_id) : "",
    ...rest,
    createdAt: toIso(createdAt),
    updatedAt: toIso(updatedAt),
    paidAt: toIso(paidAt),
    sentAt: toIso(sentAt),
    lastLoginAt: toIso(lastLoginAt),
  };
}

export async function GET() {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in to the portal." },
      { status: 401 }
    );
  }

  try {
    const db = await getMongoDatabase();

    // Ensure credential is still active and not invalidated by password reset
    if (ObjectId.isValid(session.credentialId)) {
      const cred = await db
        .collection("portal_credentials")
        .findOne({ _id: new ObjectId(session.credentialId) });
      if (
        !cred ||
        cred.status !== "active" ||
        isSessionInvalidatedByPasswordReset(session, cred.passwordChangedAt)
      ) {
        return NextResponse.json(
          { ok: false, error: "Portal session expired or revoked. Please sign in again." },
          { status: 401 }
        );
      }
    }

    if (session.accountType === "company") {
      let companyDoc =
        session.companyId && ObjectId.isValid(session.companyId)
          ? await db
              .collection("companies")
              .findOne({ _id: new ObjectId(session.companyId) })
          : null;

      if (!companyDoc) {
        companyDoc = await db
          .collection("companies")
          .findOne({ email: session.email });
      }

      const resolvedCompanyId = companyDoc
        ? companyDoc._id.toString()
        : session.companyId;
      const resolvedCompanyName = companyDoc
        ? String(companyDoc.name)
        : session.companyName || session.displayName;

      const isPaid = Boolean(
        companyDoc &&
          (companyDoc.paymentStatus === "paid" || companyDoc.planTier === "paid")
      );

      // Fetch ONLY this company's requirements
      const reqFilter = resolvedCompanyId
        ? {
            $or: [
              { companyId: resolvedCompanyId },
              { email: session.email },
            ],
          }
        : { email: session.email };

      const rawRequirements = await db
        .collection("company_requests")
        .find(reqFilter)
        .sort({ createdAt: -1 })
        .toArray();

      const requirementIds = rawRequirements.map((r) => r._id.toString());

      // Fetch ONLY this company's candidate matches / applications
      const matchOr: Record<string, unknown>[] = [{ companyId: resolvedCompanyId }];
      if (requirementIds.length > 0) {
        matchOr.push({ requirementId: { $in: requirementIds } });
      }
      const rawMatches = await db
        .collection("requirement_applications")
        .find(resolvedCompanyId ? { $or: matchOr } : { requirementId: { $in: requirementIds } })
        .sort({ createdAt: -1 })
        .toArray();

      // Fetch full candidate details for matched candidates
      const candidateObjectIds = rawMatches
        .map((m) => String(m.candidateId || ""))
        .filter((id) => ObjectId.isValid(id))
        .map((id) => new ObjectId(id));

      const matchedCandidates =
        candidateObjectIds.length > 0
          ? await db
              .collection("individual_applications")
              .find({ _id: { $in: candidateObjectIds } })
              .toArray()
          : [];

      const candidateMap = new Map(
        matchedCandidates.map((c) => [c._id.toString(), c])
      );

      const applications: Record<string, unknown>[] = rawMatches.map((m) => {
        const base = serializeGeneric(m as Record<string, unknown>);
        const cand = candidateMap.get(String(m.candidateId || ""));
        if (isPaid) {
          return {
            ...base,
            candidateEmail: cand?.email || m.candidateEmail || "",
            candidatePhone: cand?.phone || m.candidatePhone || "",
            projectUrl: cand?.projectUrl || "",
            projectSummary: cand?.projectSummary || "",
            aiTools: cand?.aiTools || "",
            college: cand?.college || "",
            clubName: cand?.clubName || "",
            availability: cand?.availability || "",
          };
        }
        // Mask direct contact fields until Paid Dashboard is active
        const firstName = String(m.candidateName || "Candidate").split(" ")[0];
        return {
          ...base,
          candidateName: `${firstName} (Unlock Paid Plan)`,
          candidateEmail: "Locked — Paid Dashboard required",
          candidatePhone: "Locked — Paid Dashboard required",
          projectUrl: "",
          projectSummary: cand?.projectSummary
            ? String(cand.projectSummary).slice(0, 110) + "..."
            : "",
          aiTools: "",
          college: cand?.college || "",
          clubName: "",
          availability: cand?.availability || "",
        };
      });

      const hired = applications.filter((a) => a.stage === "hired");

      // Paid companies can also browse the vetted talent pool to shortlist directly
      let vettedPool: Record<string, unknown>[] = [];
      if (isPaid) {
        const poolDocs = await db
          .collection("individual_applications")
          .find({
            status: { $in: ["vetted", "saved_pool", "pending", "submitted", "shortlisted"] },
            showInQueue: { $ne: false },
          })
          .sort({ createdAt: -1 })
          .limit(30)
          .toArray();
        vettedPool = poolDocs.map((d) => serializeGeneric(d as Record<string, unknown>));
      }

      return NextResponse.json({
        ok: true,
        accountType: "company",
        isPaid,
        company: companyDoc
          ? serializeGeneric(companyDoc as Record<string, unknown>)
          : {
              id: resolvedCompanyId || "",
              name: resolvedCompanyName,
              code: "COMP",
              email: session.email,
              planTier: "free",
              paymentStatus: "unpaid",
              planAmount: 0,
            },
        requirements: rawRequirements.map((r) =>
          serializeGeneric(r as Record<string, unknown>)
        ),
        applications,
        hired,
        vettedPool,
      });
    }

    // Candidate Portal view
    const [credDoc, appDoc] = await Promise.all([
      ObjectId.isValid(session.credentialId)
        ? db
            .collection("portal_credentials")
            .findOne(
              { _id: new ObjectId(session.credentialId) },
              { projection: { passwordHash: 0 } }
            )
        : null,
      session.applicationId && ObjectId.isValid(session.applicationId)
        ? db
            .collection("individual_applications")
            .findOne({ _id: new ObjectId(session.applicationId) })
        : db.collection("individual_applications").findOne({ email: session.email }),
    ]);

    const candidateMatchFilter: Record<string, unknown>[] = [
      { candidateEmail: session.email },
    ];
    if (appDoc) {
      candidateMatchFilter.push({ candidateId: appDoc._id.toString() });
    }

    const rawCandidateMatches = await db
      .collection("requirement_applications")
      .find({ $or: candidateMatchFilter })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      ok: true,
      accountType: "candidate",
      credential: credDoc
        ? serializeGeneric(credDoc as Record<string, unknown>)
        : {
            id: session.credentialId,
            email: session.email,
            displayName: session.displayName,
            status: "active",
          },
      application: appDoc
        ? serializeGeneric(appDoc as Record<string, unknown>)
        : null,
      matches: rawCandidateMatches.map((m) =>
        serializeGeneric(m as Record<string, unknown>)
      ),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in GET /api/portal/dashboard:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load portal dashboard." },
      { status: 500 }
    );
  }
}
