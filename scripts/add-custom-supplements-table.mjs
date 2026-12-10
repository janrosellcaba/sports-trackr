/**
 * Additive restore of CustomSupplement + User.supplementsSeeded for live SQLite.
 * Safe to re-run. Does not drop data.
 */
import "dotenv/config";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL || "";
if (!url.startsWith("file:")) {
  console.log("Skipping CustomSupplement restore; DATABASE_URL is not a SQLite file.");
  process.exit(0);
}

const dbPath = url.slice("file:".length).replace(/\?.*$/, "");
if (!fs.existsSync(dbPath)) {
  console.log(`SQLite file missing at ${dbPath}; nothing to patch.`);
  process.exit(0);
}

const db = new Database(dbPath);
const userCols = db.prepare(`PRAGMA table_info("User")`).all();
if (!userCols.some((col) => col.name === "supplementsSeeded")) {
  db.exec(
    `ALTER TABLE "User" ADD COLUMN "supplementsSeeded" BOOLEAN NOT NULL DEFAULT false`,
  );
  console.log("Added User.supplementsSeeded");
}

const tables = db
  .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'CustomSupplement'`)
  .all();
if (tables.length === 0) {
  db.exec(`
    CREATE TABLE "CustomSupplement" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "nameKey" TEXT NOT NULL,
      "defaultDose" TEXT NOT NULL DEFAULT '',
      "amountKind" TEXT NOT NULL DEFAULT 'text',
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CustomSupplement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE INDEX "CustomSupplement_userId_idx" ON "CustomSupplement"("userId");
    CREATE UNIQUE INDEX "CustomSupplement_userId_nameKey_key" ON "CustomSupplement"("userId", "nameKey");
  `);
  console.log("Created CustomSupplement table");
} else {
  console.log("CustomSupplement already present");
}

db.close();
