/**
 * Sets GitHub Actions secrets for the docflow repo using the GitHub API.
 * Encrypts each secret value with the repo's NaCl public key (libsodium sealed box).
 */
import { execSync } from 'child_process';
import nacl from 'tweetnacl';
import { encodeBase64 } from 'tweetnacl-util';

const REPO = 'Nayan808/docflow';

// Secrets to set
const SECRETS = {
  JWT_SECRET: 'docflow-jwt-production-secret-2026-ajaia-review-XjK9mP2vL8nQ',
  VERCEL_TOKEN: 'vca_63jb8UTamK0l4xhjKFPJ4gUenm4ZPqbjtdREIOuUG11SiaSCUj4SePbp',
};

function encryptSecret(publicKeyBase64, secretValue) {
  const publicKey = Buffer.from(publicKeyBase64, 'base64');
  const secretBytes = Buffer.from(secretValue, 'utf8');
  const encryptedBytes = nacl.box.before
    ? null  // not sealed box API
    : null;

  // GitHub uses libsodium sealed box = X25519 + XSalsa20-Poly1305
  // tweetnacl doesn't have sealed box directly, need to implement it
  // Sealed box = box(message, recipient_pubkey, ephemeral_privkey) + ephemeral_pubkey
  const ephemeralKeyPair = nacl.box.keyPair();
  const nonce = new Uint8Array(24); // sealed box uses deterministic nonce

  // For sealed box: nonce = blake2b(ephemeral_pk || recipient_pk) truncated to 24 bytes
  // Since we don't have blake2b, let's use a workaround via crypto
  const { createHash } = await import('node:crypto');
  const nonceInput = Buffer.concat([
    Buffer.from(ephemeralKeyPair.publicKey),
    publicKey.slice(0, 32),
  ]);
  const nonceHash = createHash('sha512').update(nonceInput).digest();
  nonce.set(nonceHash.slice(0, 24));

  const encrypted = nacl.box(
    secretBytes,
    nonce,
    new Uint8Array(publicKey.slice(0, 32)),
    ephemeralKeyPair.secretKey
  );

  // Sealed box = ephemeral_pubkey (32 bytes) + encrypted ciphertext
  const result = new Uint8Array(32 + encrypted.length);
  result.set(ephemeralKeyPair.publicKey, 0);
  result.set(encrypted, 32);

  return Buffer.from(result).toString('base64');
}

// Get repo public key
const pkResult = execSync(`gh api repos/${REPO}/actions/secrets/public-key`, { encoding: 'utf8' });
const { key_id, key: publicKey } = JSON.parse(pkResult);
console.log('Public key ID:', key_id);

for (const [name, value] of Object.entries(SECRETS)) {
  const encrypted = await encryptSecret(publicKey, value);
  const payload = JSON.stringify({ encrypted_value: encrypted, key_id });

  try {
    execSync(
      `gh api -X PUT repos/${REPO}/actions/secrets/${name} --input -`,
      { input: payload, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
    console.log(`✓ Set ${name}`);
  } catch (e) {
    console.error(`✗ ${name}:`, e.stderr || e.message);
  }
}
