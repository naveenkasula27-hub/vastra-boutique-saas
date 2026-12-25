-- Vastra — boutique store OS. Multi-tenant: every row belongs to a store.
-- Run with:  npm run migrate

CREATE TABLE IF NOT EXISTS stores (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           TEXT NOT NULL,
  slug           TEXT UNIQUE NOT NULL,
  gstin          TEXT NOT NULL DEFAULT '',
  phone          TEXT NOT NULL DEFAULT '',
  email          TEXT NOT NULL DEFAULT '',
  address        TEXT NOT NULL DEFAULT '',
  city           TEXT NOT NULL DEFAULT '',
  state          TEXT NOT NULL DEFAULT 'Telangana',
  state_code     TEXT NOT NULL DEFAULT '36',
  pincode        TEXT NOT NULL DEFAULT '',
  invoice_prefix TEXT NOT NULL DEFAULT 'INV',
  upi_id         TEXT NOT NULL DEFAULT '',
  plan           TEXT NOT NULL DEFAULT 'trial',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id      INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'owner',
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_users_store ON users(store_id);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS products (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL DEFAULT '',
  brand      TEXT NOT NULL DEFAULT '',
  hsn        TEXT NOT NULL DEFAULT '6109',
  fabric     TEXT NOT NULL DEFAULT '',
  gst_rate   NUMERIC(5,2) NOT NULL DEFAULT 5,
  cost_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  mrp        NUMERIC(12,2) NOT NULL DEFAULT 0,
  sell_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  low_stock  INTEGER NOT NULL DEFAULT 3,
  swatch     TEXT NOT NULL DEFAULT '#1e3a8a',
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id);

CREATE TABLE IF NOT EXISTS variants (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size       TEXT NOT NULL DEFAULT 'Free',
  color      TEXT NOT NULL DEFAULT '',
  sku        TEXT NOT NULL,
  barcode    TEXT NOT NULL DEFAULT '',
  stock      INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_variant_sku ON variants(store_id, sku);
CREATE INDEX IF NOT EXISTS idx_variant_product ON variants(product_id);

CREATE TABLE IF NOT EXISTS stock_moves (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  qty        INTEGER NOT NULL,
  kind       TEXT NOT NULL,
  ref        TEXT NOT NULL DEFAULT '',
  note       TEXT NOT NULL DEFAULT '',
  user_id    INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_moves_store ON stock_moves(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moves_variant ON stock_moves(variant_id);

CREATE TABLE IF NOT EXISTS customers (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL DEFAULT '',
  email      TEXT NOT NULL DEFAULT '',
  notes      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cust_phone ON customers(store_id, phone);

CREATE TABLE IF NOT EXISTS invoices (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id     INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  number       TEXT NOT NULL,
  customer_id  INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  subtotal     NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  taxable      NUMERIC(12,2) NOT NULL DEFAULT 0,
  cgst         NUMERIC(12,2) NOT NULL DEFAULT 0,
  sgst         NUMERIC(12,2) NOT NULL DEFAULT 0,
  igst         NUMERIC(12,2) NOT NULL DEFAULT 0,
  total        NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid         NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL DEFAULT 'cash',
  status       TEXT NOT NULL DEFAULT 'paid',
  note         TEXT NOT NULL DEFAULT '',
  user_id      INTEGER,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_inv_number ON invoices(store_id, number);
CREATE INDEX IF NOT EXISTS idx_inv_date ON invoices(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS invoice_items (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id      INTEGER NOT NULL,
  invoice_id    INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  variant_id    INTEGER,
  name          TEXT NOT NULL,
  sku           TEXT NOT NULL DEFAULT '',
  size          TEXT NOT NULL DEFAULT '',
  color         TEXT NOT NULL DEFAULT '',
  hsn           TEXT NOT NULL DEFAULT '',
  gst_rate      NUMERIC(5,2) NOT NULL DEFAULT 5,
  qty           INTEGER NOT NULL DEFAULT 1,
  price         NUMERIC(12,2) NOT NULL DEFAULT 0,
  line_discount NUMERIC(12,2) NOT NULL DEFAULT 0,
  taxable       NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax           NUMERIC(12,2) NOT NULL DEFAULT 0,
  total         NUMERIC(12,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_items_inv ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_items_store ON invoice_items(store_id);

CREATE TABLE IF NOT EXISTS suppliers (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL DEFAULT '',
  gstin      TEXT NOT NULL DEFAULT '',
  city       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS counters (
  store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  key      TEXT NOT NULL,
  value    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (store_id, key)
);
