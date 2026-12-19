const { Pool } = require("pg");
function postgres() {
  const url = new URL(process.env.DATABASE_URL || process.env.POSTGRES_URL);
  if (!["postgresql:", "postgres:"].includes(url.protocol))
    throw Error("PostgreSQL URL required");
  for (const param of ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert"])
    url.searchParams.delete(param);
  const pool = new Pool({
    connectionString: url.href,
    ssl: { rejectUnauthorized: true },
    max: 4,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  });
  return {
    query: (...a) => pool.query(...a),
    exec: (s) => pool.query(s),
    close: () => pool.end(),
    async transaction(fn) {
      const c = await pool.connect();
      try {
        await c.query("begin");
        const result = await fn(c);
        await c.query("commit");
        return result;
      } catch (e) {
        await c.query("rollback");
        throw e;
      } finally {
        c.release();
      }
    },
  };
}
module.exports = { postgres };
if (require.main === module) {
  if (process.env.CONFIRM_SETUP !== "ssafy17" || !process.argv[2])
    throw Error("Read HOSTING.md before setup");
  const db = postgres();
  require("./server")
    .create(db, false, { folder: process.argv[2], setup: true })
    .then(() => console.log("Account store ready"))
    .catch((e) => {
      console.error("Setup failed", e.code || "Check configuration and files");
      process.exitCode = 1;
    })
    .finally(() => db.close());
}
