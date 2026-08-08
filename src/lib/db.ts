import { Pool } from "pg";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://quickbite:quickbite@localhost:5432/quickbite";

declare global {
  var quickbitePool: Pool | undefined;
}

export const db =
  globalThis.quickbitePool ??
  new Pool({
    connectionString,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.quickbitePool = db;
}
