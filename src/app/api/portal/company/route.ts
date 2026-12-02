import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { BRAND } from "@/lib/hirebinge-data";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";
import { getPortalSession } from "@/lib/portal-auth";

const COMPANY_ALLOWED_STAGES = [
  "pre_saved",
  "pending",
  "shortlisted",
  "interviewing",
  "hired",
  "rejected",
] as const;

async function resolveCompanyScope(
  db: Awaited<ReturnType<typeof getMongoDatabase>>,
  companyId: string | null,
  email: string,
  displayName: string
) {
  let companyDoc =
    companyId && ObjectId.isValid(companyId)
      ? await db.collection("companies").findOne({ _id: new ObjectId(companyId) })
      : null;
  if (!companyDoc) {
    companyDoc = await db.collection("companies").findOne({ email });
  }
  const resolvedId = companyDoc ? companyDoc._id.toString() : companyId;
  const isPaid = Boolean(
    companyDoc &&
      (companyDoc.paymentStatus === "paid" || companyDoc.planTier === "paid")
  );
  return {
    companyDoc,
    resolvedId,
    resolvedName: companyDoc ? String(companyDoc.name) : displayName,
    isPaid,
  };
}

export async function POST(request: NextRequest) {
  const session = await getPortalSession();
  if (!session || session.accountType !== "company") {
    return NextResponse.json(
      { ok: false, error: "Company portal access required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = sanitizeText(body.action, 40);
    const db = await getMongoDatabase();
    const scope = await resolveCompanyScope(
      db,
      session.companyId,
      session.email,
      session.displayName
    );

    if (action === "create_requirement") {
      const roleTrack = sanitizeText(body.roleTrack, 80) || "Software development";
      const roleTitle = sanitizeText(body.roleTitle, 120);
      const skillsRequired = sanitizeText(body.skillsRequired, 300);
      const durationMonths = sanitizeText(body.durationMonths, 40) || "3 months";
      const monthlyStipend = Number(body.monthlyStipend);
      const positionsCount = Math.max(1, Number(body.positionsCount) || 1);
      const projectDescription = sanitizeText(body.projectDescription, 1000);

      if (!roleTitle || !skillsRequired || !projectDescription) {
        return NextResponse.json(
          {
            ok: false,
            error: "Role title, skills required, and project description are required.",
          },
          { status: 400 }
        );
      }

      if (!Number.isFinite(monthlyStipend) || monthlyStipend < BRAND.minimumStipend) {
        return NextResponse.json(
          {
            ok: false,
            error: `Minimum stipend must be at least ${BRAND.minimumStipendFormatted}/month.`,
          },
          { status: 400 }
        );
      }

      const now = new Date();
      const doc = {
        companyId: scope.resolvedId,
        companyName: scope.resolvedName,
        contactName: scope.companyDoc?.contactName || scope.resolvedName,
        email: session.email,
        phone: scope.companyDoc?.phone || "",
        roleTrack,
        roleTitle,
        skillsRequired,
        durationMonths,
        monthlyStipend,
        positionsCount,
        mentorAvailable: true,
        projectDescription,
        status: "open",
        createdBy: "company_portal",
        createdAt: now,
        updatedAt: now,
      };

      const result = await db.collection("company_requests").insertOne(doc);
      return NextResponse.json(
        {
          ok: true,
          id: result.insertedId.toString(),
          message: `Requirement "${roleTitle}" created.`,
        },
        { status: 201 }
      );
    }

    if (action === "shortlist_candidate") {
      if (!scope.isPaid) {
        return NextResponse.json(
          {
            ok: false,
            error: "Paid Dashboard access is required to shortlist candidates directly from the pool.",
          },
          { status: 403 }
        );
      }

      const requirementId = sanitizeText(body.requirementId, 60);
      const candidateId = sanitizeText(body.candidateId, 60);
      const stage = body.stage === "pre_saved" ? "pre_saved" : "shortlisted";

      if (!ObjectId.isValid(requirementId) || !ObjectId.isValid(candidateId)) {
        return NextResponse.json(
          { ok: false, error: "Valid requirementId and candidateId are required." },
          { status: 400 }
        );
      }

      const reqDoc = await db.collection("company_requests").findOne({
        _id: new ObjectId(requirementId),
        $or: [{ companyId: scope.resolvedId }, { email: session.email }],
      });

      if (!reqDoc) {
        return NextResponse.json(
          { ok: false, error: "Requirement not found for your company." },
          { status: 404 }
        );
      }

      const candDoc = await db
        .collection("individual_applications")
        .findOne({ _id: new ObjectId(candidateId) });

      if (!candDoc) {
        return NextResponse.json(
          { ok: false, error: "Candidate not found." },
          { status: 404 }
        );
      }

      const existing = await db.collection("requirement_applications").findOne({
        requirementId,
        candidateId,
      });

      if (existing) {
        return NextResponse.json(
          { ok: false, error: "Candidate is already in this requirement pipeline." },
          { status: 409 }
        );
      }

      const now = new Date();
      const matchDoc = {
        companyId: scope.resolvedId,
        companyName: scope.resolvedName,
        requirementId,
        requirementTitle: reqDoc.roleTitle || reqDoc.roleTrack || "Intern Role",
        candidateId,
        candidateName: candDoc.fullName || "Candidate",
        candidateEmail: candDoc.email || "",
        candidatePhone: candDoc.phone || "",
        candidateTrack: candDoc.track || "",
        candidateSkills: Array.isArray(candDoc.skills) ? candDoc.skills : [],
        stage,
        stipendAgreed: Number(reqDoc.monthlyStipend) || 10000,
        startDate: "",
        assignedBy: "company_portal",
        adminNotes: "",
        companyNotes: "",
        createdAt: now,
        updatedAt: now,
      };

      const res = await db.collection("requirement_applications").insertOne(matchDoc);
      return NextResponse.json(
        {
          ok: true,
          id: res.insertedId.toString(),
          message: `${candDoc.fullName} added to ${matchDoc.requirementTitle}.`,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/portal/company:", error);
    return NextResponse.json(
      { ok: false, error: "Could not process company portal request." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getPortalSession();
  if (!session || session.accountType !== "company") {
    return NextResponse.json(
      { ok: false, error: "Company portal access required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = sanitizeText(body.action, 40);
    const id = sanitizeText(body.id, 60);

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ ok: false, error: "Invalid record ID." }, { status: 400 });
    }

    const db = await getMongoDatabase();
    const scope = await resolveCompanyScope(
      db,
      session.companyId,
      session.email,
      session.displayName
    );

    if (action === "update_match") {
      if (!scope.isPaid) {
        return NextResponse.json(
          {
            ok: false,
            error: "Paid Dashboard activation is required to interview or hire candidates.",
          },
          { status: 403 }
        );
      }

      const myReqs = await db
        .collection("company_requests")
        .find(
          { $or: [{ companyId: scope.resolvedId }, { email: session.email }] },
          { projection: { _id: 1 } }
        )
        .toArray();
      const myReqIds = myReqs.map((r) => r._id.toString());

      const existing = await db.collection("requirement_applications").findOne({
        _id: new ObjectId(id),
        $or: [
          { companyId: scope.resolvedId },
          { requirementId: { $in: myReqIds } },
        ],
      });

      if (!existing) {
        return NextResponse.json(
          { ok: false, error: "Application not found for your company." },
          { status: 404 }
        );
      }

      const now = new Date();
      const updates: Record<string, unknown> = { updatedAt: now };

      if (typeof body.stage === "string") {
        if (!COMPANY_ALLOWED_STAGES.includes(body.stage as (typeof COMPANY_ALLOWED_STAGES)[number])) {
          return NextResponse.json({ ok: false, error: "Invalid stage." }, { status: 400 });
        }
        updates.stage = body.stage;
      }

      if (body.stipendAgreed !== undefined) {
        const stip = Number(body.stipendAgreed);
        if (Number.isFinite(stip) && stip >= BRAND.minimumStipend) {
          updates.stipendAgreed = stip;
        }
      }
      if (typeof body.startDate === "string") {
        updates.startDate = sanitizeText(body.startDate, 40);
      }
      if (typeof body.companyNotes === "string") {
        updates.companyNotes = sanitizeText(body.companyNotes, 600);
      }

      await db
        .collection("requirement_applications")
        .updateOne({ _id: new ObjectId(id) }, { $set: updates });

      if (updates.stage === "hired") {
        if (existing.candidateId && ObjectId.isValid(String(existing.candidateId))) {
          await db
            .collection("individual_applications")
            .updateOne(
              { _id: new ObjectId(String(existing.candidateId)) },
              { $set: { status: "hired", updatedAt: now } }
            );
        }
        if (existing.requirementId && ObjectId.isValid(String(existing.requirementId))) {
          await db
            .collection("company_requests")
            .updateOne(
              { _id: new ObjectId(String(existing.requirementId)) },
              { $set: { status: "hired", updatedAt: now } }
            );
        }
      }

      return NextResponse.json({ ok: true, message: "Application updated." });
    }

    if (action === "update_requirement") {
      const nextStatus = body.status === "closed" ? "closed" : "open";
      const res = await db.collection("company_requests").updateOne(
        {
          _id: new ObjectId(id),
          $or: [{ companyId: scope.resolvedId }, { email: session.email }],
        },
        { $set: { status: nextStatus, updatedAt: new Date() } }
      );
      if (res.matchedCount === 0) {
        return NextResponse.json(
          { ok: false, error: "Requirement not found for your company." },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, message: `Requirement marked ${nextStatus}.` });
    }

    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in PATCH /api/portal/company:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update company record." },
      { status: 500 }
    );
  }
}
