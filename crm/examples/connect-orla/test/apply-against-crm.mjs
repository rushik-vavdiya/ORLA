// Runs backfill-orla.js --apply against a REAL running CRM, with an Orla-shaped fixture database as the source.
//   CRM_API_KEY=... CRM_BASE_URL=http://localhost:5100 node test/apply-against-crm.mjs
import { execFileSync } from "node:child_process";
import { startOrlaFixture } from "./fixture.js";
if (!process.env.CRM_API_KEY) { console.error("Set CRM_API_KEY (needs contacts:upsert, orders:write, tickets:write) and CRM_BASE_URL."); process.exit(1); }
const orla = await startOrlaFixture();
try {
  const run = () => execFileSync(process.execPath, ["backfill-orla.js", "--apply"], { env: { ...process.env, ORLA_MONGODB_URI: orla.uri }, encoding: "utf8" });
  console.log("--- first run"); console.log(run().split("\nSample users payload")[0]);
  console.log("--- second run (must change nothing)"); console.log(run().split("\nSample users payload")[0]);
} finally { await orla.stop(); }
