/**
 * Additive schema sync for the Docker image.
 * Never uses --force-reset or --accept-data-loss.
 */
import "dotenv/config";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptsDir = path.join(root, "scripts");

const url = process.env.DATABASE_URL || "file:/app/data/dev.db";
if (!url.startsWith("file:")) {
  console.error("DATABASE_URL must be a SQLite file: URL");
  process.exit(1);
}

const dbPath = url.slice("file:".length).replace(/\?.*$/, "");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

function runNode(script) {
  const full = path.join(scriptsDir, script);
  if (!fs.existsSync(full)) {
    console.log(`Skipping missing script ${script}`);
    return;
  }
  console.log(`→ ${script}`);
  const result = spawnSync(process.execPath, [full], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runPrisma(args) {
  console.log(`→ prisma ${args.join(" ")}`);
  const prismaBin = path.join(root, "node_modules", ".bin", "prisma");
  const result = spawnSync(prismaBin, args, {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

// Keep the same additive order as the old bare-metal deploy.sh.
runNode("add-dual-weights-column.mjs");
runNode("add-body-weight-table.mjs");
runNode("add-onboarding-columns.mjs");
runNode("add-profile-columns.mjs");
runNode("add-custom-supplements-table.mjs");
runPrisma(["db", "push"]);
// Housekeeping after the schema is in place.
runNode("purge-sessions.mjs");
