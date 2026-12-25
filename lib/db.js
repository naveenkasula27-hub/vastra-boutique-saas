import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const DB_PATH = path.join(process.cwd(), "data", "vastra.db");

function createDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS stores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    gstin TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    address TEXT DEFAULT '',
    city TEXT DEFAULT '',
    state TEXT DEFAULT 'Telangana',
    state_code TEXT DEFAULT '36',
    pincode TEXT DEFAULT '',
    invoice_prefix TEXT DEFAULT 'INV',
    upi_id TEXT DEFAULT '',
    plan TEXT DEFAULT 'trial',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT DEFAULT '',
    brand TEXT DEFAULT '',
    hsn TEXT DEFAULT '6109',
    fabric TEXT DEFAULT '',
    gst_rate REAL NOT NULL DEFAULT 5,
    cost_price REAL NOT NULL DEFAULT 0,
    mrp REAL NOT NULL DEFAULT 0,
    sell_price REAL NOT NULL DEFAULT 0,
    low_stock INTEGER NOT NULL DEFAULT 3,
    swatch TEXT DEFAULT '#1e3a8a',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    size TEXT DEFAULT 'Free',
    color TEXT DEFAULT '',
    sku TEXT NOT NULL,
    barcode TEXT DEFAULT '',
    stock INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_variant_sku ON variants(store_id, sku);
  CREATE INDEX IF NOT EXISTS idx_variant_product ON variants(product_id);

  CREATE TABLE IF NOT EXISTS stock_moves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
    qty INTEGER NOT NULL,
    kind TEXT NOT NULL,
    ref TEXT DEFAULT '',
    note TEXT DEFAULT '',
    user_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_moves_store ON stock_moves(store_id, created_at);

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_cust_phone ON customers(store_id, phone);

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    number TEXT NOT NULL,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    taxable REAL NOT NULL DEFAULT 0,
    cgst REAL NOT NULL DEFAULT 0,
    sgst REAL NOT NULL DEFAULT 0,
    igst REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    paid REAL NOT NULL DEFAULT 0,
    payment_mode TEXT DEFAULT 'cash',
    status TEXT DEFAULT 'paid',
    note TEXT DEFAULT '',
    user_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_inv_number ON invoices(store_id, number);
  CREATE INDEX IF NOT EXISTS idx_inv_date ON invoices(store_id, created_at);

  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    variant_id INTEGER,
    name TEXT NOT NULL,
    sku TEXT DEFAULT '',
    size TEXT DEFAULT '',
    color TEXT DEFAULT '',
    hsn TEXT DEFAULT '',
    gst_rate REAL NOT NULL DEFAULT 5,
    qty INTEGER NOT NULL DEFAULT 1,
    price REAL NOT NULL DEFAULT 0,
    line_discount REAL NOT NULL DEFAULT 0,
    taxable REAL NOT NULL DEFAULT 0,
    tax REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_items_inv ON invoice_items(invoice_id);

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    gstin TEXT DEFAULT '',
    city TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS counters (
    store_id INTEGER NOT NULL,
    key TEXT NOT NULL,
    value INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (store_id, key)
  );
  `);
}

const g = globalThis;
export const db = g.__vastraDb ?? (g.__vastraDb = createDb());

/** node:sqlite returns null-prototype rows; copy them so they cross the server/client boundary. */
const plain = (row) => (row ? { ...row } : row);

export function all(sql, params = []) {
  return db.prepare(sql).all(...params).map(plain);
}
export function get(sql, params = []) {
  return plain(db.prepare(sql).get(...params));
}
export function run(sql, params = []) {
  return db.prepare(sql).run(...params);
}
export function tx(fn) {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function nextNumber(storeId, key, prefix) {
  run(
    `INSERT INTO counters (store_id, key, value) VALUES (?, ?, 0)
     ON CONFLICT(store_id, key) DO NOTHING`,
    [storeId, key]
  );
  run(`UPDATE counters SET value = value + 1 WHERE store_id = ? AND key = ?`, [storeId, key]);
  const row = get(`SELECT value FROM counters WHERE store_id = ? AND key = ?`, [storeId, key]);
  const year = new Date().getFullYear();
  const yy = String(year).slice(2);
  const fy = new Date().getMonth() + 1 >= 4 ? `${yy}-${Number(yy) + 1}` : `${Number(yy) - 1}-${yy}`;
  return `${prefix}/${fy}/${String(row.value).padStart(4, "0")}`;
}
