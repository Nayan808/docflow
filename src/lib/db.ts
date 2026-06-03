export { prisma } from "./prisma";
export { ensureBootstrapped } from "./prisma";

// Helper to use at the top of every API route
export async function withDb() {
  const { ensureBootstrapped } = await import("./prisma");
  await ensureBootstrapped();
}
