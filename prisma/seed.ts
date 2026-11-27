import { PrismaClient } from "@prisma/client";
import { DEFAULT_PROGRAMMES } from "../src/lib/content";
import { loadEnvFiles } from "../src/lib/db-env";

loadEnvFiles();
const db = new PrismaClient();

async function main() {
  for (const p of DEFAULT_PROGRAMMES) {
    // Create missing programmes; never overwrite edits made in /admin.
    await db.programme.upsert({ where: { slug: p.slug }, update: {}, create: p });
  }
  const count = await db.programme.count();
  console.log(`Seeded programmes. ${count} in the database.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
