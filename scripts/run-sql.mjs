import { readFile } from "node:fs/promises";
import process from "node:process";
import { Client } from "pg";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Usage: node scripts/run-sql.mjs <file.sql> [...file.sql]");
  process.exit(1);
}

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://quickbite:quickbite@localhost:5432/quickbite";
const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query("BEGIN");

  for (const file of files) {
    await client.query(await readFile(file, "utf8"));
    console.log(`Applied ${file}`);
  }

  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK").catch(() => undefined);
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
