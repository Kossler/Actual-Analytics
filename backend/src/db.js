require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

if (!process.env.DATABASE_URL) {
  console.warn('[DIAG] No DATABASE_URL found in environment!');
}

// Prisma's default pool is 2 x CPU count + 1 connections. On Railway's many-core hosts that came to
// ~90 connections, each a separate Postgres process holding tens of MB after running the heavy
// analytic queries, which kept Postgres at 6-12 GB of RAM. Nearly every response is served from the
// in-memory cache, so a small pool is enough. Values set in DATABASE_URL itself take precedence.
const POOL_DEFAULTS = {
  connection_limit: process.env.DB_POOL_SIZE || '8',
  pool_timeout: '30',
};

function withPoolDefaults(rawUrl) {
  if (!rawUrl) return rawUrl;
  try {
    const url = new URL(rawUrl);
    for (const [key, value] of Object.entries(POOL_DEFAULTS)) {
      if (!url.searchParams.has(key)) url.searchParams.set(key, value);
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: withPoolDefaults(process.env.DATABASE_URL)
    }
  },
  log: ['error', 'warn'],
  errorFormat: 'minimal'
});
module.exports = prisma;
