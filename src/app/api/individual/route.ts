import { NextRequest, NextResponse } from "next/server";
import {
  getMongoDatabase,
  isValidEmail,
  MongoConfigError,
  sanitizeText,
} from "@/lib/mongodb";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const mode = body.mode === "pre_save" ? "pre_save" : "submit";
    const fullName = sanitizeText(body.fullName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const track = sanitizeText(body.track, 60);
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
    const availability = sanitizeText(body.availability, 80);
    const showInQueue = body.showInQueue !== false;

    if (mode === "pre_save") {
      if (!fullName || !email) {
        return NextResponse.json(
          {
            ok: false,
            error: "Please enter at least your full name and email to pre-save a draft.",
          },
          { status: 400 }
        );
      }
      if (!isValidEmail(email)) {
        return NextResponse.json(
          { ok: false, error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
    } else {
      if (!fullName || !email || !phone || !track || skills.length === 0 || !projectSummary) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Please complete your name, email, phone/WhatsApp, primary track, skills, and what you have built.",
          },
          { status: 400 }
        );
      }
      if (!isValidEmail(email)) {
        return NextResponse.json(
          { ok: false, error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
    }

    const db = await getMongoDatabase();
    const collection = db.collection("individual_applications");
    const nextStatus = mode === "pre_save" ? "pre_saved" : "pending";

    const existingPreSave = await collection.findOne({
      email,
      status: "pre_saved",
    });

    const payloadFields = {
      fullName,
      email,
      phone,
      track: track || "Developers",
      college,
      clubName,
      graduationYear,
      skills,
      projectUrl,
      projectSummary,
      aiTools,
      availability: availability || "Immediate · 3–6 months",
      showInQueue: mode === "pre_save" ? false : showInQueue,
      status: nextStatus,
      updatedAt: new Date(),
    };

    if (existingPreSave) {
      const appId = existingPreSave._id.toString();
      await collection.updateOne(
        { _id: existingPreSave._id },
        { $set: payloadFields }
      );
      await db.collection("portal_credentials").updateOne(
        { email, accountType: "candidate" },
        { $set: { applicationId: appId, displayName: fullName, updatedAt: new Date() } }
      );
      return NextResponse.json(
        {
          ok: true,
          id: appId,
          status: nextStatus,
          message:
            mode === "pre_save"
              ? "Application draft pre-saved! Submit whenever you are ready."
              : "Pre-saved draft finalized and submitted for review!",
        },
        { status: 200 }
      );
    }

    const result = await collection.insertOne({
      ...payloadFields,
      createdAt: new Date(),
    });
    const insertedId = result.insertedId.toString();

    await db.collection("portal_credentials").updateOne(
      { email, accountType: "candidate" },
      { $set: { applicationId: insertedId, displayName: fullName, updatedAt: new Date() } }
    );

    return NextResponse.json(
      {
        ok: true,
        id: insertedId,
        status: nextStatus,
        message:
          mode === "pre_save"
            ? "Draft pre-saved! Come back anytime with your email or portal credential."
            : "Profile submitted! Your application is now pending review.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        {
          ok: false,
          code: "MONGODB_NOT_CONFIGURED",
          error: error.message,
        },
        { status: 503 }
      );
    }
    console.error("Error in POST /api/individual:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save your application right now. Please check your MongoDB connection.",
      },
      { status: 500 }
    );
  }
}
