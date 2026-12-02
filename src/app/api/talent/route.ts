import { NextResponse } from "next/server";
import { INITIAL_QUEUE_PROFILES, QueueProfileItem } from "@/lib/hirebinge-data";
import { getMongoDatabase } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

function anonymizeName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Community Builder";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export async function GET() {
  try {
    const db = await getMongoDatabase();
    const docs = await db
      .collection("individual_applications")
      .find(
        { showInQueue: { $ne: false }, status: { $nin: ["archived", "pre_saved"] } },
        {
          projection: {
            fullName: 1,
            track: 1,
            skills: 1,
            aiTools: 1,
            projectSummary: 1,
            college: 1,
            clubName: 1,
            availability: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(8)
      .toArray();

    const communityProfiles: QueueProfileItem[] = docs.map((doc) => {
      const skillsArr: string[] = Array.isArray(doc.skills) ? doc.skills : [];
      const trackStr = typeof doc.track === "string" ? doc.track : "Developers";
      const badgeParts = [doc.clubName, doc.college].filter(Boolean);

      return {
        id: doc._id.toString(),
        roleTitle: `${trackStr} applicant`,
        track: trackStr,
        skillsLine: skillsArr.slice(0, 3).join(" · ") || "Builder · AI workflows",
        skills: skillsArr.slice(0, 5),
        aiLeverage:
          typeof doc.aiTools === "string" && doc.aiTools.trim()
            ? doc.aiTools
            : "Uses AI workflows to accelerate shipping and iteration.",
        projectHighlight:
          typeof doc.projectSummary === "string"
            ? doc.projectSummary
            : "Submitted project work to the hirebinge community.",
        candidateLabel: anonymizeName(
          typeof doc.fullName === "string" ? doc.fullName : "Builder"
        ),
        campusBadge:
          badgeParts.length > 0
            ? badgeParts.join(" · ")
            : "Curated Talent Community",
        availability:
          typeof doc.availability === "string" && doc.availability.trim()
            ? doc.availability
            : "Immediate · 3–6 months",
        source: "community",
      };
    });

    return NextResponse.json({
      ok: true,
      source: communityProfiles.length > 0 ? "mongodb+curated" : "curated-default",
      profiles: [...communityProfiles, ...INITIAL_QUEUE_PROFILES],
    });
  } catch {
    return NextResponse.json({
      ok: true,
      source: "curated-fallback",
      profiles: INITIAL_QUEUE_PROFILES,
    });
  }
}
