import { PrismaClient } from "@prisma/client";
import { resolveDatabaseEnv } from "@/lib/db-env";

// Next.js has already loaded .env.local / .env; map Neon's names if needed.
resolveDatabaseEnv();

// One client per process; reuse it across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
