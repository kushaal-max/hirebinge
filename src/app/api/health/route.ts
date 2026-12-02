import { NextResponse } from "next/server";
import { getMongoDatabase, isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isMongoConfigured();

  try {
    const db = await getMongoDatabase();
    await db.command({ ping: 1 });
    return NextResponse.json({
      ok: true,
      configured,
      localMode: !configured,
      connected: true,
      database: db.databaseName,
      message: configured
        ? "Connected to MongoDB."
        : "Local preview store active (MONGODB_URI not set in .env yet).",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to connect to MongoDB.";
    return NextResponse.json(
      {
        ok: false,
        configured,
        localMode: !configured,
        connected: false,
        message,
      },
      { status: 503 }
    );
  }
}
