import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { BRAND } from "@/lib/hirebinge-data";
import {
  getMongoDatabase,
  isValidEmail,
  MongoConfigError,
  sanitizeText,
} from "@/lib/mongodb";

function buildCompanyCode(name: string): string {
  const cleaned = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 10);
  return cleaned ? `COMP-${cleaned}` : `COMP-${Date.now().toString().slice(-4)}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const companyName = sanitizeText(body.companyName, 160);
    const contactName = sanitizeText(body.contactName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const roleTrack = sanitizeText(body.roleTrack, 80);
    const roleTitle = sanitizeText(body.roleTitle, 120);
    const skillsRequired = sanitizeText(body.skillsRequired, 300);
    const durationMonths = sanitizeText(body.durationMonths, 40);
    const monthlyStipend = Number(body.monthlyStipend);
    const mentorAvailable = body.mentorAvailable !== false;
    const projectDescription = sanitizeText(body.projectDescription, 1000);
    const shortlistedCandidateId = sanitizeText(body.shortlistedCandidateId, 80);

    if (
      !companyName ||
      !contactName ||
      !email ||
      !phone ||
      !roleTrack ||
      !skillsRequired ||
      !projectDescription
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Please fill out company details, contact info, role track, required skills, and project brief.",
        },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(monthlyStipend) || monthlyStipend < BRAND.minimumStipend) {
      return NextResponse.json(
        {
          ok: false,
          error: `Our fair-pay standard requires a minimum stipend of ${BRAND.minimumStipendFormatted} per month.`,
        },
        { status: 400 }
      );
    }

    const db = await getMongoDatabase();
    const companiesCol = db.collection("companies");

    // Link or auto-create matching company entity so Admin can manage it & issue credentials
    let companyDoc = await companiesCol.findOne({
      $or: [
        { email },
        { name: { $regex: `^${companyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } },
      ],
    });

    let companyId: string;
    if (companyDoc) {
      companyId = companyDoc._id.toString();
    } else {
      const insertCompany = await companiesCol.insertOne({
        name: companyName,
        code: buildCompanyCode(companyName),
        contactName,
        email,
        phone,
        website: "",
        industry: roleTrack,
        planTier: "free",
        paymentStatus: "unpaid",
        planAmount: 0,
        paidAt: null,
        notes: "Auto-created from /company role intake form.",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      companyId = insertCompany.insertedId.toString();
    }

    const skillChecklist = skillsRequired
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((label, idx) => ({
        id: `req-${Date.now()}-${idx}`,
        label,
        done: false,
      }));

    const doc = {
      companyId,
      companyName,
      contactName,
      email,
      phone,
      roleTrack,
      roleTitle: roleTitle || roleTrack,
      skillsRequired,
      durationMonths: durationMonths || "3 months",
      monthlyStipend,
      positionsCount: 1,
      mentorAvailable,
      projectDescription,
      shortlistedCandidateId: shortlistedCandidateId || null,
      checklist: skillChecklist,
      status: "open",
      createdBy: "public_form",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("company_requests").insertOne(doc);
    const requirementId = result.insertedId.toString();

    // Auto-connect shortlisted queue candidate to this requirement & company pipeline
    if (shortlistedCandidateId && ObjectId.isValid(shortlistedCandidateId)) {
      const candDoc = await db
        .collection("individual_applications")
        .findOne({ _id: new ObjectId(shortlistedCandidateId) });
      if (candDoc) {
        await db.collection("requirement_applications").insertOne({
          companyId,
          companyName,
          requirementId,
          requirementTitle: roleTitle || roleTrack,
          candidateId: candDoc._id.toString(),
          candidateName: candDoc.fullName || "Candidate",
          candidateEmail: candDoc.email || "",
          candidatePhone: candDoc.phone || "",
          candidateTrack: candDoc.track || "",
          candidateSkills: Array.isArray(candDoc.skills) ? candDoc.skills : [],
          stage: "shortlisted",
          stipendAgreed: monthlyStipend,
          startDate: "",
          assignedBy: "company_intake",
          adminNotes: "Requested directly from /company queue.",
          companyNotes: "",
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }

    return NextResponse.json(
      {
        ok: true,
        id: requirementId,
        companyId,
        message: "Role request queued! Your curated shortlist of vetted interns is on the way.",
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
    console.error("Error in POST /api/company:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save your hiring request right now. Please check your MongoDB connection.",
      },
      { status: 500 }
    );
  }
}
