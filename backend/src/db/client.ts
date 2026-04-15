import { Pool, QueryResult, QueryResultRow } from "pg";
import { env } from "../config/env.js";

export const isDatabaseEnabled = Boolean(env.DATABASE_URL);

export const pool = env.DATABASE_URL
  ? new Pool({
      connectionString: env.DATABASE_URL
    })
  : null;

export async function dbQuery<T extends QueryResultRow>(
  text: string,
  values?: unknown[]
): Promise<QueryResult<T>> {
  if (!pool) {
    throw new Error("Database is not configured");
  }

  return pool.query<T>(text, values);
}

export async function closeDatabaseConnection() {
  if (pool) {
    await pool.end();
  }
}
