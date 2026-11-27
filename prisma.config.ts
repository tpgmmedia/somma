import { defineConfig } from "prisma/config";
import { loadEnvFiles } from "./src/lib/db-env";

// Prisma CLI reads the same env files as Next.js (.env.local, then .env)
// and accepts Neon's variable names.
loadEnvFiles();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { seed: "tsx prisma/seed.ts" },
});
