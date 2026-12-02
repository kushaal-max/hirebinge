import { Db, MongoClient } from "mongodb";
import { getLocalDatabase } from "@/lib/local-db";

export class MongoConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MongoConfigError";
  }
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _mongoCachedUri: string | undefined;
}

function getRawUri(): string {
  return (process.env.MONGODB_URI || "").trim();
}

export function isMongoConfigured(): boolean {
  const uri = getRawUri();
  if (!uri) return false;
  if (
    uri.includes("<username>") ||
    uri.includes("<password>") ||
    uri.includes("<cluster>")
  ) {
    return false;
  }
  return uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://");
}

function resolveDatabaseName(uri: string): string {
  const envDb = (process.env.MONGODB_DB || "").trim();
  if (envDb) return envDb;

  try {
    const withoutQuery = uri.split("?")[0];
    const schemeEnd = withoutQuery.indexOf("://");
    if (schemeEnd !== -1) {
      const rest = withoutQuery.slice(schemeEnd + 3);
      const slashIndex = rest.indexOf("/");
      if (slashIndex !== -1) {
        const dbPart = rest.slice(slashIndex + 1).trim();
        if (dbPart) return dbPart;
      }
    }
  } catch {
    // Fallback below
  }

  return "hirebinge";
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = getRawUri();
  if (!isMongoConfigured()) {
    throw new MongoConfigError(
      "MONGODB_URI is not configured in .env."
    );
  }

  if (!globalThis._mongoClientPromise || globalThis._mongoCachedUri !== uri) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 7000,
    });
    globalThis._mongoCachedUri = uri;
    globalThis._mongoClientPromise = client.connect().catch((err) => {
      globalThis._mongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis._mongoClientPromise;
}

export async function getMongoDatabase(): Promise<Db> {
  if (!isMongoConfigured()) {
    // Seamlessly fall back to the local file-backed preview database when MONGODB_URI is empty
    return getLocalDatabase() as unknown as Db;
  }
  const uri = getRawUri();
  const client = await getMongoClient();
  const dbName = resolveDatabaseName(uri);
  return client.db(dbName);
}

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
