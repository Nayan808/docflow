import { execSync, spawnSync } from "child_process";
import { existsSync } from "fs";

const SCOPE = "nayan808s-projects";
const VERCEL_PROJECT_ID = "prj_0OumGRCs2xZ0jwfEXYhR7Hilotf6";

// Find the snap code XDG path with valid Vercel auth
let XDG_DATA_HOME = "";
for (const v of ["241", "240"]) {
  const path = `/home/nayan/snap/code/${v}/.local/share`;
  if (existsSync(`${path}/com.vercel.cli/auth.json`)) {
    XDG_DATA_HOME = path;
    console.log(`Using auth from snap/code/${v} (XDG_DATA_HOME=${path})`);
    break;
  }
}

const env = {
  ...process.env,
  ...(XDG_DATA_HOME ? { XDG_DATA_HOME } : {}),
  VERCEL_PROJECT_ID,
  VERCEL_ORG_ID: "team_87BjBtmXBCQX64ux9okxYHCh",
};

const opts = {
  encoding: "utf8" as const,
  stdio: ["ignore", "pipe", "pipe"] as ["ignore", "pipe", "pipe"],
  timeout: 300000,
  cwd: process.cwd(),
  env,
};

function run(cmd: string): boolean {
  console.log("$", cmd);
  try {
    const out = execSync(cmd, opts);
    if (out?.trim()) console.log(out.trim().slice(0, 500));
    return true;
  } catch (e: unknown) {
    const err = e as { stdout?: string; stderr?: string };
    const se = err.stderr?.trim() ?? "";
    const so = err.stdout?.trim() ?? "";
    if (se) console.error("stderr:", se.slice(0, 500));
    if (so) console.log("stdout:", so.slice(0, 500));
    return false;
  }
}

// Remove .vercel dir to force fresh link
execSync("rm -rf .vercel", { encoding: "utf8", stdio: "ignore" });

// Deploy
console.log("\n── Deploying to Vercel ──");
const ok = run(`vercel deploy --prod --yes`);
if (!ok) {
  console.log("Retrying with explicit scope...");
  run(`vercel deploy --prod --yes --scope=${SCOPE}`);
}
