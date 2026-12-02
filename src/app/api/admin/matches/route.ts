import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";

const VALID_STAGES = [
  "pre_saved",
  "pending",
  "shortlisted",
  "interviewing",
  "hired",
  "rejected",
] as const;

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
    const requirementId = sanitizeText(body.requirementId, 60);
    const candidateId = sanitizeText(body.candidateId, 60);
    const stage = VALID_STAGES.includes(body.stage) ? body.stage : "shortlisted";
    const stipendAgreed = Number(body.stipendAgreed) || 0;
    const startDate = sanitizeText(body.startDate, 40);
    const adminNotes = sanitizeText(body.adminNotes, 600);

    if (!ObjectId.isValid(requirementId) || !ObjectId.isValid(candidateId)) {
      return NextResponse.json(
        { ok: false, error: "Valid requirementId and candidateId are required." },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const [reqDoc, candDoc] = await Promise.all([
      db.collection("company_requests").findOne({ _id: new ObjectId(requirementId) }),
      db.collection("individual_applications").findOne({ _id: new ObjectId(candidateId) }),
    ]);

    if (!reqDoc || !candDoc) {
      return NextResponse.json(
        { ok: false, error: "Requirement or candidate record not found." },
        { status: 404 }
      );
    }

    // Prevent duplicate assignment for same candidate + requirement
    const existing = await db.collection("requirement_applications").findOne({
      requirementId,
      candidateId,
    });

    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: "This candidate is already assigned to that requirement.",
        },
        { status: 409 }
      );
    }

    // Ensure companyId exists
    let companyId = reqDoc.companyId ? String(reqDoc.companyId) : "";
    if (!companyId && reqDoc.email) {
      const comp = await db
        .collection("companies")
        .findOne({ email: String(reqDoc.email).toLowerCase() });
      if (comp) companyId = comp._id.toString();
    }

    const now = new Date();
    const matchDoc = {
      companyId: companyId || null,
      companyName: reqDoc.companyName || "Partner Company",
      requirementId,
      requirementTitle: reqDoc.roleTitle || reqDoc.roleTrack || "Intern Role",
      candidateId,
      candidateName: candDoc.fullName || "Candidate",
      candidateEmail: candDoc.email || "",
      candidatePhone: candDoc.phone || "",
      candidateTrack: candDoc.track || "",
      candidateSkills: Array.isArray(candDoc.skills) ? candDoc.skills : [],
      stage,
      stipendAgreed: stipendAgreed || Number(reqDoc.monthlyStipend) || 10000,
      startDate,
      assignedBy: session.email,
      adminNotes,
      companyNotes: "",
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("requirement_applications").insertOne(matchDoc);

    // Sync status back to candidate & requirement when hired/shortlisted
    if (stage === "hired") {
      await Promise.all([
        db
          .collection("individual_applications")
          .updateOne({ _id: new ObjectId(candidateId) }, { $set: { status: "hired", updatedAt: now } }),
        db
          .collection("company_requests")
          .updateOne({ _id: new ObjectId(requirementId) }, { $set: { status: "hired", updatedAt: now } }),
      ]);
    } else if (stage === "shortlisted" || stage === "interviewing") {
      await db
        .collection("individual_applications")
        .updateOne({ _id: new ObjectId(candidateId) }, { $set: { status: "shortlisted", updatedAt: now } });
    }

    return NextResponse.json(
      {
        ok: true,
        id: result.insertedId.toString(),
        message: `${candDoc.fullName} assigned to ${reqDoc.companyName} (${matchDoc.requirementTitle}).`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/admin/matches:", error);
    return NextResponse.json(
      { ok: false, error: "Could not assign candidate to requirement." },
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
      return NextResponse.json({ ok: false, error: "Invalid match ID." }, { status: 400 });
    }

    const db = await getMongoDatabase();
    const existing = await db
      .collection("requirement_applications")
      .findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return NextResponse.json({ ok: false, error: "Match not found." }, { status: 404 });
    }

    const now = new Date();
    const updates: Record<string, unknown> = {
      updatedAt: now,
      updatedBy: session.email,
    };

    if (typeof body.stage === "string") {
      if (!VALID_STAGES.includes(body.stage as (typeof VALID_STAGES)[number])) {
        return NextResponse.json({ ok: false, error: "Invalid stage." }, { status: 400 });
      }
      updates.stage = body.stage;
    }
    if (body.stipendAgreed !== undefined) {
      const stip = Number(body.stipendAgreed);
      if (Number.isFinite(stip) && stip >= 0) updates.stipendAgreed = stip;
    }
    if (typeof body.startDate === "string") {
      updates.startDate = sanitizeText(body.startDate, 40);
    }
    if (typeof body.adminNotes === "string") {
      updates.adminNotes = sanitizeText(body.adminNotes, 600);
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

    return NextResponse.json({ ok: true, message: "Match updated." });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in PATCH /api/admin/matches:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update match." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
    const requirementId = sanitizeText(body.requirementId, 60);
    const candidateId = sanitizeText(body.candidateId, 60);

    const db = await getMongoDatabase();
    let filter: Record<string, unknown> | null = null;
    if (id && ObjectId.isValid(id)) {
      filter = { _id: new ObjectId(id) };
    } else if (
      requirementId &&
      candidateId &&
      ObjectId.isValid(requirementId) &&
      ObjectId.isValid(candidateId)
    ) {
      filter = { requirementId, candidateId };
    }

    if (!filter) {
      return NextResponse.json(
        { ok: false, error: "Provide valid match id or requirementId + candidateId." },
        { status: 400 }
      );
    }

    const result = await db.collection("requirement_applications").deleteOne(filter);
    if (result.deletedCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Match not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, message: "Unticked from requirement." });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in DELETE /api/admin/matches:", error);
    return NextResponse.json(
      { ok: false, error: "Could not remove match." },
      { status: 500 }
    );
  }
}
