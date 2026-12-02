import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { BRAND } from "@/lib/hirebinge-data";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";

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
    const companyId = sanitizeText(body.companyId, 60);
    const roleTrack = sanitizeText(body.roleTrack, 80) || "Software development";
    const roleTitle = sanitizeText(body.roleTitle, 120);
    const skillsRequired = sanitizeText(body.skillsRequired, 300);
    const durationMonths = sanitizeText(body.durationMonths, 40) || "3 months";
    const monthlyStipend = Number(body.monthlyStipend);
    const positionsCount = Math.max(1, Number(body.positionsCount) || 1);
    const projectDescription = sanitizeText(body.projectDescription, 1000);

    if (!ObjectId.isValid(companyId)) {
      return NextResponse.json(
        { ok: false, error: "Please select a valid company." },
        { status: 400 }
      );
    }

    if (!roleTitle || !skillsRequired || !projectDescription) {
      return NextResponse.json(
        {
          ok: false,
          error: "Role title, required skills, and project description are required.",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(monthlyStipend) || monthlyStipend < BRAND.minimumStipend) {
      return NextResponse.json(
        {
          ok: false,
          error: `Stipend must meet our minimum fair-pay standard of ${BRAND.minimumStipendFormatted}/month.`,
        },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const company = await db
      .collection("companies")
      .findOne({ _id: new ObjectId(companyId) });

    if (!company) {
      return NextResponse.json(
        { ok: false, error: "Selected company not found." },
        { status: 404 }
      );
    }

    const skillItems = skillsRequired
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10)
      .map((label, idx) => ({
        id: `req-${Date.now()}-${idx}`,
        label,
        done: false,
      }));

    const customChecklist = Array.isArray(body.checklist)
      ? body.checklist
          .map((item: unknown, idx: number) => {
            if (!item || typeof item !== "object") return null;
            const rec = item as { id?: unknown; label?: unknown; done?: unknown };
            const label = sanitizeText(rec.label, 120);
            if (!label) return null;
            return {
              id: sanitizeText(rec.id, 60) || `chk-${idx}`,
              label,
              done: Boolean(rec.done),
            };
          })
          .filter(Boolean)
      : null;

    const doc = {
      companyId,
      companyName: company.name,
      contactName: company.contactName || company.name,
      email: company.email,
      phone: company.phone || "",
      roleTrack,
      roleTitle,
      skillsRequired,
      durationMonths,
      monthlyStipend,
      positionsCount,
      mentorAvailable: true,
      projectDescription,
      checklist: customChecklist && customChecklist.length > 0 ? customChecklist : skillItems,
      status: "open",
      createdBy: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("company_requests").insertOne(doc);

    return NextResponse.json(
      {
        ok: true,
        id: result.insertedId.toString(),
        message: `Requirement "${roleTitle}" added under ${company.name}.`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in POST /api/admin/requirements:", error);
    return NextResponse.json(
      { ok: false, error: "Could not create requirement." },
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
      return NextResponse.json(
        { ok: false, error: "Invalid requirement ID." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {
      updatedAt: new Date(),
      updatedBy: session.email,
    };

    if (Array.isArray(body.checklist)) {
      updates.checklist = body.checklist
        .map((item: unknown, idx: number) => {
          if (!item || typeof item !== "object") return null;
          const rec = item as { id?: unknown; label?: unknown; done?: unknown };
          const label = sanitizeText(rec.label, 140);
          if (!label) return null;
          return {
            id: sanitizeText(rec.id, 60) || `chk-${Date.now()}-${idx}`,
            label,
            done: Boolean(rec.done),
          };
        })
        .filter(Boolean)
        .slice(0, 30);
    }

    if (
      typeof body.status === "string" &&
      ["open", "shortlisted", "interviewing", "hired", "closed"].includes(body.status)
    ) {
      updates.status = body.status;
    }

    const db = await getMongoDatabase();
    const result = await db
      .collection("company_requests")
      .updateOne({ _id: new ObjectId(id) }, { $set: updates });

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Requirement not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, message: "Requirement checklist updated." });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Error in PATCH /api/admin/requirements:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update requirement." },
      { status: 500 }
    );
  }
}
