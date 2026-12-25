import pg from "pg";
import { AsyncLocalStorage } from "node:async_hooks";

const { Pool, types } = pg;

// Return NUMERIC as a JS number. Every money column here is well inside
// the safe-integer range once scaled, and the app does its own rounding.
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
// Return BIGINT as a number rather than a string, for the COUNT(*) results.
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

/**
 * The pool is built on first use, not at import. A build step imports these
 * modules without a database to hand, and should not fall over for it.
 */
function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and put your Supabase transaction-pooler string in it."
    );
  }
  return new Pool({
    connectionString,
    // Supabase's pooler presents a cert the Node bundle does not carry.
    ssl: { rejectUnauthorized: false },
    // The transaction pooler multiplexes for us, so each instance needs few.
    max: Number(process.env.DB_POOL_MAX || 5),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

const g = globalThis;
export function getPool() {
  if (!g.__vastraPool) g.__vastraPool = createPool();
  return g.__vastraPool;
}

/** Kept for scripts that want to close the pool when they finish. */
export const pool = {
  query: (...a) => getPool().query(...a),
  connect: (...a) => getPool().connect(...a),
  end: () => (g.__vastraPool ? g.__vastraPool.end() : Promise.resolve()),
};

/** Holds the client of the transaction currently in progress, if any. */
const txStore = new AsyncLocalStorage();

/**
 * The SQL in this app is written with `?` placeholders. Turn them into the
 * $1, $2 … that Postgres wants, leaving anything inside quotes alone.
 */
function toPg(sql) {
  let out = "";
  let n = 0;
  let quote = null;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (quote) {
      out += c;
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      out += c;
      continue;
    }
    out += c === "?" ? `$${++n}` : c;
  }
  return out;
}

/** Tables keyed by something other than `id`, so RETURNING id must not be appended. */
const NO_ID_TABLES = new Set(["counters", "sessions"]);

function withReturningId(sql) {
  const m = /^\s*INSERT\s+INTO\s+"?([a-z_]+)"?/i.exec(sql);
  if (!m) return sql;
  if (NO_ID_TABLES.has(m[1].toLowerCase())) return sql;
  if (/\bRETURNING\b/i.test(sql)) return sql;
  return `${sql.trim().replace(/;\s*$/, "")} RETURNING id`;
}

async function exec(sql, params) {
  const client = txStore.getStore();
  if (client) return client.query(toPg(sql), params);
  return getPool().query(toPg(sql), params);
}

export async function all(sql, params = []) {
  const res = await exec(sql, params);
  return res.rows;
}

export async function get(sql, params = []) {
  const res = await exec(sql, params);
  return res.rows[0];
}

/**
 * Mirrors the shape the SQLite driver returned, so call sites reading
 * `.changes` and `.lastInsertRowid` keep working.
 */
export async function run(sql, params = []) {
  const res = await exec(withReturningId(sql), params);
  return {
    changes: res.rowCount ?? 0,
    lastInsertRowid: res.rows?.[0]?.id,
    rows: res.rows,
  };
}

/**
 * Runs `fn` inside a transaction. Every all/get/run called within it — however
 * deep — goes through the same client, because of the AsyncLocalStorage above.
 */
export async function tx(fn) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const out = await txStore.run(client, fn);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* the connection is already gone; nothing to roll back */
    }
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Next number in a per-store series, e.g. MB/26-27/0004.
 * The UPDATE … RETURNING is atomic, so two tills cannot take the same number.
 */
export async function nextNumber(storeId, key, prefix) {
  await run(
    `INSERT INTO counters (store_id, key, value) VALUES (?, ?, 0)
     ON CONFLICT (store_id, key) DO NOTHING`,
    [storeId, key]
  );
  const row = await get(
    `UPDATE counters SET value = value + 1
      WHERE store_id = ? AND key = ? RETURNING value`,
    [storeId, key]
  );
  const now = new Date();
  const yy = String(now.getFullYear()).slice(2);
  const fy = now.getMonth() + 1 >= 4 ? `${yy}-${Number(yy) + 1}` : `${Number(yy) - 1}-${yy}`;
  return `${prefix}/${fy}/${String(row.value).padStart(4, "0")}`;
}
