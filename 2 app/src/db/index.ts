import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __affiliateHubPool?: Pool;
};

export const pool =
  globalForDb.__affiliateHubPool ??
  new Pool({
    connectionString: databaseUrl,
    // Enable SSL for hosted databases (Neon, Supabase, Railway, etc.)
    ssl: databaseUrl.includes("sslmode=require") || databaseUrl.includes("neon.tech")
      ? { rejectUnauthorized: false }
      : undefined,
    // Serverless-friendly: keep pool small, close idle connections fast
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__affiliateHubPool = pool;
}

export const db = drizzle(pool);
