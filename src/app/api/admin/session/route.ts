import { NextResponse } from "next/server";
import { getAdminSession, isAdminEnvConfigured } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isAdminEnvConfigured();
  const session = await getAdminSession();
  return NextResponse.json({
    ok: true,
    configured,
    authenticated: Boolean(session),
    email: session?.email || null,
  });
}
