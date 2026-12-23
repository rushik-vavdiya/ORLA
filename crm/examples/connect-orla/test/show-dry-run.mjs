// Runs backfill-orla.js in dry-run mode against the Orla-shaped fixture and prints what a person would see.
import { execFileSync } from "node:child_process";
import { startOrlaFixture } from "./fixture.js";
const orla = await startOrlaFixture();
try {
  console.log("$ ORLA_MONGODB_URI=<read-only uri> node backfill-orla.js --dry-run\n");
  console.log(execFileSync(process.execPath, ["backfill-orla.js", "--dry-run"], { env: { ...process.env, ORLA_MONGODB_URI: orla.uri }, encoding: "utf8" }));
} finally { await orla.stop(); }
