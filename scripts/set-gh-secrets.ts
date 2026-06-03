/**
 * Sets GitHub Actions secrets for Vercel deployment using the GitHub REST API.
 * Encrypts secrets using libsodium sealed box (as required by GitHub).
 */
import { execSync } from "child_process";
import sodium from "libsodium-wrappers";

const REPO = "Nayan808/docflow";

const SECRETS: Record<string, string> = {
  JWT_SECRET: "docflow-jwt-production-secret-2026-ajaia-review-XjK9mP2vL8nQ",
  VERCEL_TOKEN: "vca_63jb8UTamK0l4xhjKFPJ4gUenm4ZPqbjtdREIOuUG11SiaSCUj4SePbp",
  VERCEL_ORG_ID: "nayan808s-projects",
};

async function main() {
  await sodium.ready;

  const pkResult = execSync(`gh api repos/${REPO}/actions/secrets/public-key`, {
    encoding: "utf8",
  });
  const { key_id, key: publicKeyB64 } = JSON.parse(pkResult);
  console.log("Repo public key ID:", key_id);

  const publicKey = sodium.from_base64(publicKeyB64, sodium.base64_variants.ORIGINAL);

  for (const [name, value] of Object.entries(SECRETS)) {
    const secretBytes = sodium.from_string(value);
    const encrypted = sodium.crypto_box_seal(secretBytes, publicKey);
    const encryptedB64 = sodium.to_base64(encrypted, sodium.base64_variants.ORIGINAL);

    const payload = JSON.stringify({ encrypted_value: encryptedB64, key_id });

    try {
      execSync(`gh api -X PUT repos/${REPO}/actions/secrets/${name} --input -`, {
        input: payload,
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
      });
      console.log(`✓ Set ${name}`);
    } catch (e: unknown) {
      const err = e as { stderr?: Buffer; message?: string };
      console.error(`✗ ${name}:`, err.stderr?.toString() ?? err.message);
    }
  }
}

main().catch(console.error);
