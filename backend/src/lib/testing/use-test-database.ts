// Import this first in *.db.test.ts files: it points the Prisma client at the
// throwaway test database before anything else loads it.

/**
 * URL of the throwaway database for tests that write data, or null to skip them.
 * Refuses any database whose name does not end in "_test".
 */
const resolveTestDatabaseUrl = (): string | null => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return null;
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) {
    throw new Error(`TEST_DATABASE_URL must point at a database whose name ends in "_test" (got "${name}")`);
  }
  return url;
};

export const testDatabaseUrl = resolveTestDatabaseUrl();

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.JWT_SECRET ||= "db-test-jwt-secret";
}
