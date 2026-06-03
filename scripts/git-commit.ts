import { execSync } from "child_process";

const msg = process.argv[2] ?? "chore: update";

try {
  execSync(`git commit --no-gpg-sign -m "${msg}"`, {
    stdio: ["ignore", "inherit", "inherit"],
    timeout: 30000,
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: "0",
      GIT_EDITOR: "true",
      GIT_AUTHOR_NAME: "Nayan",
      GIT_AUTHOR_EMAIL: "nayan@addinfi.com",
      GIT_COMMITTER_NAME: "Nayan",
      GIT_COMMITTER_EMAIL: "nayan@addinfi.com",
    },
  });
} catch (e: unknown) {
  const err = e as { stderr?: Buffer; message?: string };
  console.error("Commit failed:", err.message);
  process.exit(1);
}
