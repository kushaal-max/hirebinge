import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";
import { getPortalSession } from "@/lib/portal-auth";

export async function POST(request: NextRequest) {
  const session = await getPortalSession();
  if (!session || session.accountType !== "candidate") {
    return NextResponse.json(
      { ok: false, error: "Candidate portal access required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const mode = body.mode === "pre_save" ? "pre_save" : "submit";

    const fullName = sanitizeText(body.fullName, 120) || session.displayName;
    const phone = sanitizeText(body.phone, 40);
    const track = sanitizeText(body.track, 60) || "Developers";
    const college = sanitizeText(body.college, 160);
    const clubName = sanitizeText(body.clubName, 140);
    const graduationYear = sanitizeText(body.graduationYear, 20);
    const skills = Array.isArray(body.skills)
      ? body.skills
          .map((item: unknown) => sanitizeText(item, 40))
          .filter(Boolean)
          .slice(0, 15)
      : sanitizeText(body.skills, 300)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15);
    const projectUrl = sanitizeText(body.projectUrl, 300);
    const projectSummary = sanitizeText(body.projectSummary, 800);
    const aiTools = sanitizeText(body.aiTools, 400);
    const availability = sanitizeText(body.availability, 80) || "Immediate · 3–6 months";

    if (mode === "submit" && (!phone || skills.length === 0 || !projectSummary)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Phone/WhatsApp, core skills, and your project summary are required to submit.",
        },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const appsCol = db.collection("individual_applications");

    const existing =
      session.applicationId && ObjectId.isValid(session.applicationId)
        ? await appsCol.findOne({ _id: new ObjectId(session.applicationId) })
        : await appsCol.findOne({ email: session.email });

    const preserveReviewedStatus =
      existing &&
      ["vetted", "saved_pool", "shortlisted", "matched", "hired", "placed"].includes(
        String(existing.status || "")
      );

    const nextStatus =
      mode === "pre_save"
        ? preserveReviewedStatus
          ? String(existing.status)
          : "pre_saved"
        : preserveReviewedStatus
        ? String(existing.status)
        : "pending";

    const now = new Date();
    const fields = {
      fullName,
      email: session.email,
      phone,
      track,
      college,
      clubName,
      graduationYear,
      skills,
      projectUrl,
      projectSummary,
      aiTools,
      availability,
      status: nextStatus,
      showInQueue: mode === "pre_save" ? Boolean(existing?.showInQueue) : true,
      updatedAt: now,
    };

    if (existing) {
      await appsCol.updateOne({ _id: existing._id }, { $set: fields });
      await db.collection("requirement_applications").updateMany(
        {
          $or: [
            { candidateId: existing._id.toString() },
            { candidateEmail: session.email },
          ],
        },
        {
          $set: {
            candidateName: fullName,
            candidatePhone: phone,
            candidateTrack: track,
            candidateSkills: skills,
            updatedAt: now,
          },
        }
      );
      return NextResponse.json({
        ok: true,
        id: existing._id.toString(),
        status: nextStatus,
        message:
          mode === "pre_save"
            ? "Saved draft in your portal."
            : "Application saved and submitted!",
      });
    }

    const inserted = await appsCol.insertOne({
      ...fields,
      createdAt: now,
    });

    await db.collection("portal_credentials").updateOne(
      { email: session.email },
      { $set: { applicationId: inserted.insertedId.toString(), updatedAt: now } }
    );

    return NextResponse.json(
      {
        ok: true,
        id: inserted.insertedId.toString(),
        status: nextStatus,
        message:
          mode === "pre_save"
            ? "Application pre-saved to your credential!"
            : "Application submitted!",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/portal/candidate:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save candidate application." },
      { status: 500 }
    );
  }
}
