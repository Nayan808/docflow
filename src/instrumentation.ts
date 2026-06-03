export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureBootstrapped } = await import("./lib/prisma");
    await ensureBootstrapped();
  }
}
