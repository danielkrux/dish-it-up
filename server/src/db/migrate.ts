import { migrate } from "drizzle-orm/node-postgres/migrator";

import { validateEnv } from "../env";
import { db, pool } from "./index";

async function runMigrations() {
  validateEnv();
  try {
    await migrate(db, { migrationsFolder: "./src/db/migrations" });
    console.log("Database migrations complete.");
  } finally {
    await pool.end();
  }
}

await runMigrations();
