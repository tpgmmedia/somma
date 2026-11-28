/**
 * Creates (or resets the password of) a SOMMA admin account.
 *   npm run admin:create
 * Uses the same database as the site (.env.local / .env, or the shell's
 * DATABASE_URL). The password is typed here and only its hash is stored.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { PrismaClient } from "@prisma/client";
import { loadEnvFiles } from "../src/lib/db-env";

loadEnvFiles();

let muted = false;
const out = new Writable({
  write(chunk, enc, cb) {
    if (!muted) process.stdout.write(chunk, enc);
    cb();
  },
});
const rl = createInterface({ input: process.stdin, output: out, terminal: true });
const ask = (q: string, hidden = false) =>
  new Promise<string>((resolve) => {
    process.stdout.write(q);
    muted = hidden;
    rl.question("", (a) => {
      muted = false;
      if (hidden) process.stdout.write("\n");
      resolve(a.trim());
    });
  });

async function main() {
  const { hashPassword, MIN_PASSWORD } = await import("../src/lib/auth");
  const db = new PrismaClient();
  console.log("\nSOMMA admin account\n");
  const name = await ask("Name: ");
  const email = (await ask("Email: ")).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("That email address does not look right.");
  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) {
    const yes = (await ask(`${email} already exists. Reset its password? (y/N) `)).toLowerCase();
    if (yes !== "y") return console.log("Nothing changed.");
  }
  const password = await ask(`Password (at least ${MIN_PASSWORD} characters, hidden): `, true);
  if (password.length < MIN_PASSWORD) throw new Error(`Use at least ${MIN_PASSWORD} characters.`);
  const again = await ask("Repeat password: ", true);
  if (again !== password) throw new Error("The passwords do not match.");

  const passwordHash = await hashPassword(password);
  if (existing) {
    await db.adminUser.update({
      where: { id: existing.id },
      // A reset also clears two-step verification (lost phone); it is set up again at the next sign-in.
      data: { passwordHash, name: name || existing.name, failedLogins: 0, lockedUntil: null, totpEnabled: false, totpSecret: null, totpLastStep: null, recoveryCodes: [] },
    });
    await db.adminSession.deleteMany({ where: { userId: existing.id } });
    console.log(`\nPassword reset for ${email}. Two-step verification will be set up again at the next sign-in at /admin/login.`);
  } else {
    await db.adminUser.create({ data: { email, name, passwordHash } });
    console.log(`\nAdmin created for ${email}. Sign in at /admin/login.`);
  }
  await db.$disconnect();
}

main()
  .catch((e) => {
    console.error(`\n${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
