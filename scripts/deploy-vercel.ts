import { execSync } from "child_process";

const TOKEN = "vca_63jb8UTamK0l4xhjKFPJ4gUenm4ZPqbjtdREIOuUG11SiaSCUj4SePbp";
const SCOPE = "nayan808s-projects";
const VERCEL_PROJECT_ID = "prj_0OumGRCs2xZ0jwfEXYhR7Hilotf6";

const opts = {
  encoding: "utf8" as const,
  stdio: ["ignore", "pipe", "pipe"] as ["ignore", "pipe", "pipe"],
  timeout: 300000,
  cwd: process.cwd(),
  env: {
    ...process.env,
    VERCEL_TOKEN: TOKEN,
    VERCEL_ORG_ID: "team_87BjBtmXBCQX64ux9okxYHCh",
    VERCEL_PROJECT_ID,
  },
};

function run(cmd: string, ignoreError = false): string {
  console.log("$", cmd.replace(TOKEN, "***"));
  try {
    const out = execSync(cmd, opts);
    if (out?.trim()) console.log(out.trim().slice(0, 200));
    return out ?? "";
  } catch (e: unknown) {
    const err = e as { stdout?: string; stderr?: string; message?: string };
    if (!ignoreError) {
      console.error("stderr:", err.stderr?.trim()?.slice(0, 500) ?? "");
      console.error("stdout:", err.stdout?.trim()?.slice(0, 500) ?? "");
    }
    return "";
  }
}

// Set JWT_SECRET env var for the project
console.log("\n── Setting environment variables ──");
run(
  `vercel env add JWT_SECRET production --token="${TOKEN}" --scope=${SCOPE} --yes`,
  true
);

// Try adding via API instead
console.log("\n── Setting JWT_SECRET via API ──");
const payload = JSON.stringify({
  key: "JWT_SECRET",
  value: "docflow-jwt-production-secret-2026-ajaia-review-XjK9mP2vL8nQ",
  type: "encrypted",
  target: ["production", "preview"],
});
run(
  `gh api -X POST https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/env --input - <<<'${payload}'`,
  true
);

// Deploy
console.log("\n── Deploying to Vercel ──");
run(`vercel deploy --prod --yes --scope ${SCOPE} --token="${TOKEN}"`);
