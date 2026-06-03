import { execSync } from 'child_process';

const REPO = 'Nayan808/docflow';

const secrets = [
  ['JWT_SECRET', 'docflow-jwt-production-secret-2026-ajaia-review-XjK9mP2vL8'],
  ['VERCEL_TOKEN', 'vca_63jb8UTamK0l4xhjKFPJ4gUenm4ZPqbjtdREIOuUG11SiaSCUj4SePbp'],
];

for (const [name, value] of secrets) {
  try {
    execSync(`gh secret set ${name} -R ${REPO} --body ${JSON.stringify(value)}`, {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 15000,
    });
    console.log(`✓ Set ${name}`);
  } catch (e) {
    console.error(`✗ ${name}:`, e.stderr?.toString() ?? e.message);
  }
}
