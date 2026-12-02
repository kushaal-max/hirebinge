import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getMongoDatabase, MongoConfigError, sanitizeText } from "@/lib/mongodb";

const ALLOWED_STATUSES: Record<string, string[]> = {
  individual_applications: [
    "pre_saved",
    "pending",
    "submitted",
    "vetted",
    "saved_pool",
    "shortlisted",
    "matched",
    "hired",
    "placed",
    "archived",
  ],
  college_partnerships: ["requested", "scheduled", "partnered", "archived"],
  company_requests: ["open", "shortlisted", "interviewing", "hired", "closed"],
};

const DELETABLE_COLLECTIONS = [
  "individual_applications",
  "college_partnerships",
  "company_requests",
  "companies",
  "portal_credentials",
  "requirement_applications",
] as const;

function isAllowedPatchCollection(
  name: string
): name is keyof typeof ALLOWED_STATUSES {
  return Object.prototype.hasOwnProperty.call(ALLOWED_STATUSES, name);
}

function isAllowedDeleteCollection(
  name: string
): name is (typeof DELETABLE_COLLECTIONS)[number] {
  return (DELETABLE_COLLECTIONS as readonly string[]).includes(name);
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
    const collection = sanitizeText(body.collection, 60);
    const id = sanitizeText(body.id, 60);

    if (!isAllowedPatchCollection(collection)) {
      return NextResponse.json(
        { ok: false, error: "Invalid collection name." },
        { status: 400 }
      );
    }

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { ok: false, error: "Invalid record ID." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
      updatedBy: session.email,
    };

    if (typeof body.status === "string") {
      const nextStatus = sanitizeText(body.status, 40);
      if (!ALLOWED_STATUSES[collection].includes(nextStatus)) {
        return NextResponse.json(
          { ok: false, error: `Invalid status '${nextStatus}'.` },
          { status: 400 }
        );
      }
      updateFields.status = nextStatus;
    }

    if (typeof body.adminNotes === "string") {
      updateFields.adminNotes = sanitizeText(body.adminNotes, 1000);
    }

    if (
      collection === "individual_applications" &&
      typeof body.showInQueue === "boolean"
    ) {
      updateFields.showInQueue = body.showInQueue;
    }

    const db = await getMongoDatabase();
    const result = await db
      .collection(collection)
      .updateOne({ _id: new ObjectId(id) }, { $set: updateFields });

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Record updated.",
      updateFields,
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Error in PATCH /api/admin/record:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update record." },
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
    const collection = sanitizeText(body.collection, 60);
    const id = sanitizeText(body.id, 60);

    if (!isAllowedDeleteCollection(collection)) {
      return NextResponse.json(
        { ok: false, error: "Invalid collection name." },
        { status: 400 }
      );
    }

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { ok: false, error: "Invalid record ID." },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const result = await db
      .collection(collection)
      .deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Record not found." },
        { status: 404 }
      );
    }

    if (collection === "companies") {
      await db.collection("portal_credentials").updateMany(
        { companyId: id },
        { $set: { status: "revoked", updatedAt: new Date() } }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Record deleted.",
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Error in DELETE /api/admin/record:", error);
    return NextResponse.json(
      { ok: false, error: "Could not delete record." },
      { status: 500 }
    );
  }
}
