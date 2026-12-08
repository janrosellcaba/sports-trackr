/**
 * Delete expired Session rows. Safe to run repeatedly; does nothing if the
 * table does not exist yet. Auth already ignores expired sessions on read.
 */
import "dotenv/config";
import Database from "better-sqlite3";

const url = process.env.DATABASE_URL || "file:./dev.db";
if (!url.startsWith("file:")) {
  console.log("Skipping session purge; DATABASE_URL is not a SQLite file.");
  process.exit(0);
}

const dbPath = url.slice("file:".length).replace(/\?.*$/, "");
const db = new Database(dbPath);

const table = db
  .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'Session'`)
  .get();
if (!table) {
  console.log("Session table not found; skip purge.");
  db.close();
  process.exit(0);
}

// Prisma stores DateTime as epoch milliseconds or as an ISO string depending
// on the driver, so handle both representations.
const now = new Date();
const result = db
  .prepare(
    `DELETE FROM "Session"
     WHERE (typeof("expiresAt") IN ('integer', 'real') AND "expiresAt" < ?)
        OR (typeof("expiresAt") = 'text' AND "expiresAt" < ?)`,
  )
  .run(now.getTime(), now.toISOString());

console.log(`Purged ${result.changes} expired session(s).`);
db.close();
