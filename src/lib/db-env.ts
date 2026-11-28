/**
 * Accepts either the standard Prisma names (DATABASE_URL, DIRECT_URL) or the
 * names in the Neon-generated .env.local (DATABASE_URL_POOLER and the
 * unpooled URL). The direct URL is the pooled one with "-pooler" removed
 * from the host, which is how Neon names its direct endpoint.
 */
const toDirect = (url: string) => {
  try {
    const u = new URL(url);
    u.hostname = u.hostname.replace("-pooler.", ".");
    return u.toString();
  } catch {
    return url;
  }
};

export function resolveDatabaseEnv(env: NodeJS.ProcessEnv = process.env) {
  const pooled = env.DATABASE_URL || env.DATABASE_URL_POOLER;
  const unpooled = env.DIRECT_URL || env.DATABASE_URL_UNPOOLED || env.DATABASE_URL_UNPOOLER || env.DATABSE_URL_UNPOOLER || pooled;
  if (pooled && !env.DATABASE_URL) env.DATABASE_URL = pooled;
  if (unpooled && !env.DIRECT_URL) env.DIRECT_URL = toDirect(unpooled);
}

/** Load .env.local then .env (existing variables win), then resolve the database names. */
export function loadEnvFiles() {
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(file);
    } catch {
      // file not present
    }
  }
  resolveDatabaseEnv();
}
