import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/** One pool per process (api, worker, scripts). Reads DATABASE_URL from the environment. */
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
export type Db = typeof db;
export { schema };
