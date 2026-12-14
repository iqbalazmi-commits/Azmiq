import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { normalizeDatabaseUrl } from "./url";

/* ===========================================================================
   DATABASE CLIENT

   One schema, two drivers:

     DATABASE_URL set    -> postgres.js against real PostgreSQL (prod, staging)
     DATABASE_URL unset  -> PGlite, an embedded PostgreSQL in ./.pgdata

   PGlite is real PostgreSQL compiled to WASM, not a shim - the same SQL, the
   same types, the same migrations. It exists so `npm run dev` works on a
   laptop with nothing installed. Production always points at a real server.

   Nothing in this file may ever be imported by a Client Component. The data
   layer in lib/data.ts is the only thing the app should import.
   =========================================================================== */

type Schema = typeof schema;
export type Database = PostgresJsDatabase<Schema>;

// Cached on globalThis so Next.js hot reload does not open a fresh pool - or a
// second PGlite instance holding a lock on ./.pgdata - on every file save.
const globalForDb = globalThis as unknown as {
  __azmiqDb?: Database;
  __azmiqClose?: () => Promise<void>;
};

/* `next build` renders pages in several workers at once, and each worker has
   its own pool. At 10 connections a worker, a build could ask the production
   database for more connections than it allows ("too many clients"), which
   failed the deploys of 30 Nov - 11 Dec and 12 Dec. While building, each
   worker gets at most 3, the setting every successful deploy of 12 Dec used.
   (1 was tried on 14 Dec and failed: pages queued behind one connection and
   passed the time limit.) next.config.mjs matches the number of pages a
   worker builds at once to this. The live site keeps the normal pool. */
const BUILDING = process.env.NEXT_PHASE === "phase-production-build";
const BUILD_POOL_MAX = 3;

function createDb(): Database {
  const raw = process.env.DATABASE_URL;

  if (raw) {
    const url = normalizeDatabaseUrl(raw);
    const client = postgres(url, {
      max: Number(process.env.DATABASE_POOL_MAX ?? (BUILDING ? BUILD_POOL_MAX : 10)),
      idle_timeout: 20,
      connect_timeout: 10,
      // Transaction-mode poolers (PgBouncer, Supabase, Neon) cannot hold
      // prepared statements across checkouts.
      prepare: !/pgbouncer|pooler/i.test(url),
    });
    globalForDb.__azmiqClose = () => client.end();
    return drizzlePg(client, { schema });
  }

  const client = new PGlite(process.env.PGLITE_DIR ?? "./.pgdata");
  globalForDb.__azmiqClose = () => client.close();
  return drizzlePglite(client, { schema }) as unknown as Database;
}

export const db: Database = globalForDb.__azmiqDb ?? (globalForDb.__azmiqDb = createDb());

/** True when running on the embedded dev database. Surfaced in the admin panel
    so nobody mistakes a laptop database for production. */
export const usingEmbeddedDatabase = !process.env.DATABASE_URL;

/** Only for scripts - the long-running server never closes its pool. */
export async function closeDb() {
  await globalForDb.__azmiqClose?.();
}

export { schema };
