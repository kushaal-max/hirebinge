import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getMongoDatabase, isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

function serializeDoc(doc: Record<string, unknown>) {
  const { _id, createdAt, updatedAt, paidAt, sentAt, lastLoginAt, ...rest } = doc;
  const toIso = (val: unknown) =>
    val instanceof Date ? val.toISOString() : typeof val === "string" ? val : null;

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
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in as admin." },
      { status: 401 }
    );
  }

  const mongoConfigured = isMongoConfigured();

  try {
    const db = await getMongoDatabase();

    const [
      rawIndividuals,
      rawColleges,
      rawCompanyRequests,
      rawCompanyAccounts,
      rawCredentials,
      rawMatches,
    ] = await Promise.all([
      db
        .collection("individual_applications")
        .find({})
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray(),
      db
        .collection("college_partnerships")
        .find({})
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray(),
      db
        .collection("company_requests")
        .find({})
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray(),
      db
        .collection("companies")
        .find({})
        .sort({ createdAt: -1 })
        .limit(300)
        .toArray(),
      db
        .collection("portal_credentials")
        .find({}, { projection: { passwordHash: 0 } })
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray(),
      db
        .collection("requirement_applications")
        .find({})
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray(),
    ]);

    const individuals = rawIndividuals.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );
    const colleges = rawColleges.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );
    const companies = rawCompanyRequests.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );
    const companyAccounts = rawCompanyAccounts.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );
    const credentials = rawCredentials.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );
    const matches = rawMatches.map((d) =>
      serializeDoc(d as Record<string, unknown>)
    );

    const preSavedIndividuals = rawIndividuals.filter(
      (d) => d.status === "pre_saved"
    ).length;

    const pendingIndividuals = rawIndividuals.filter(
      (d) => d.status === "pending" || d.status === "submitted"
    ).length;

    const vettedIndividuals = rawIndividuals.filter(
      (d) =>
        d.status === "vetted" ||
        d.status === "saved_pool" ||
        d.status === "shortlisted" ||
        d.status === "matched"
    ).length;

    const hiredIndividuals = rawIndividuals.filter(
      (d) => d.status === "hired" || d.status === "placed"
    ).length;

    const partneredColleges = rawColleges.filter(
      (d) => d.status === "scheduled" || d.status === "partnered"
    ).length;

    const openCompanies = rawCompanyRequests.filter(
      (d) =>
        d.status === "open" ||
        d.status === "shortlisted" ||
        d.status === "interviewing"
    ).length;

    const stipends = rawCompanyRequests
      .map((d) => Number(d.monthlyStipend))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avgStipend =
      stipends.length > 0
        ? Math.round(stipends.reduce((acc, n) => acc + n, 0) / stipends.length)
        : 0;

    const paidCompanies = rawCompanyAccounts.filter(
      (d) => d.paymentStatus === "paid" || d.planTier === "paid"
    ).length;

    const sentCredentials = rawCredentials.filter(
      (d) => d.sentStatus === "sent"
    ).length;

    const hiredMatches = rawMatches.filter((d) => d.stage === "hired").length;

    return NextResponse.json({
      ok: true,
      mongoConfigured,
      localMode: !mongoConfigured,
      database: db.databaseName,
      counts: {
        total: individuals.length + colleges.length + companies.length,
        individual: individuals.length,
        college: colleges.length,
        company: companies.length,
        preSavedIndividuals,
        pendingIndividuals,
        vettedIndividuals,
        hiredIndividuals,
        partneredColleges,
        openCompanies,
        avgStipend,
        companyAccounts: companyAccounts.length,
        paidCompanies,
        credentials: credentials.length,
        sentCredentials,
        matches: matches.length,
        hiredMatches,
      },
      individuals,
      colleges,
      companies,
      companyAccounts,
      credentials,
      matches,
    });
  } catch (error) {
    console.error("Error in GET /api/admin/data:", error);
    return NextResponse.json(
      {
        ok: false,
        mongoConfigured: true,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch records from MongoDB.",
      },
      { status: 500 }
    );
  }
}
