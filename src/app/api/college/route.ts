import { NextRequest, NextResponse } from "next/server";
import {
  getMongoDatabase,
  isValidEmail,
  MongoConfigError,
  sanitizeText,
} from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getMongoDatabase();
    const docs = await db
      .collection("college_partnerships")
      .find(
        { status: { $ne: "archived" } },
        {
          projection: {
            collegeName: 1,
            clubName: 1,
            domains: 1,
            status: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      ok: true,
      clubs: docs.map((d) => ({
        id: d._id.toString(),
        collegeName: d.collegeName || "",
        clubName: d.clubName || "",
        domains: Array.isArray(d.domains) ? d.domains : [],
        status: d.status || "requested",
      })),
    });
  } catch {
    return NextResponse.json({ ok: true, clubs: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const collegeName = sanitizeText(body.collegeName, 160);
    const clubName = sanitizeText(body.clubName, 160);
    const contactName = sanitizeText(body.contactName, 120);
    const contactRole = sanitizeText(body.contactRole, 100);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const memberCount = sanitizeText(body.memberCount, 40);
    const sessionFormat = sanitizeText(body.sessionFormat, 60);
    const domains = Array.isArray(body.domains)
      ? body.domains
          .map((item: unknown) => sanitizeText(item, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [];
    const notes = sanitizeText(body.notes, 800);

    if (!collegeName || !clubName || !contactName || !email || !phone) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Please enter your college name, club name, coordinator name, email, and phone/WhatsApp.",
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

    const db = await getMongoDatabase();
    const collection = db.collection("college_partnerships");

    const doc = {
      collegeName,
      clubName,
      contactName,
      contactRole: contactRole || "Club Lead",
      email,
      phone,
      memberCount,
      sessionFormat: sessionFormat || "Campus Visit / Interactive Session",
      domains,
      notes,
      status: "requested",
      createdAt: new Date(),
    };

    const result = await collection.insertOne(doc);

    return NextResponse.json(
      {
        ok: true,
        id: result.insertedId.toString(),
        message: "Club partnership request submitted! Kushaal will reach out to plan your session.",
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
    console.error("Error in POST /api/college:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save your club request right now. Please check your MongoDB connection.",
      },
      { status: 500 }
    );
  }
}
