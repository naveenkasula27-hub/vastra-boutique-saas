import { all, get } from "./db.js";

/** SQLite stores created_at as UTC 'YYYY-MM-DD HH:MM:SS'. Use localtime for day buckets. */
const DAY = `date(created_at, 'localtime')`;

export function dashboard(storeId) {
  const today = get(
    `SELECT COUNT(*) bills, COALESCE(SUM(total),0) sales
       FROM invoices WHERE store_id = ? AND status != 'cancelled' AND ${DAY} = date('now','localtime')`,
    [storeId]
  );
  const yesterday = get(
    `SELECT COALESCE(SUM(total),0) sales FROM invoices
      WHERE store_id = ? AND status != 'cancelled' AND ${DAY} = date('now','localtime','-1 day')`,
    [storeId]
  );
  const month = get(
    `SELECT COUNT(*) bills, COALESCE(SUM(total),0) sales
       FROM invoices WHERE store_id = ? AND status != 'cancelled'
        AND strftime('%Y-%m', created_at, 'localtime') = strftime('%Y-%m','now','localtime')`,
    [storeId]
  );
  const pieces = get(
    `SELECT COALESCE(SUM(ii.qty),0) q FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status != 'cancelled' AND ${"date(i.created_at, 'localtime')"} = date('now','localtime')`,
    [storeId]
  );
  const stock = get(
    `SELECT COALESCE(SUM(v.stock),0) units,
            COALESCE(SUM(v.stock * p.cost_price),0) cost,
            COALESCE(SUM(v.stock * p.sell_price),0) retail
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1`,
    [storeId]
  );
  const due = get(
    `SELECT COALESCE(SUM(total - paid),0) amt, COUNT(*) n FROM invoices
      WHERE store_id = ? AND status = 'due'`,
    [storeId]
  );
  const payments = all(
    `SELECT payment_mode, COALESCE(SUM(total),0) amt FROM invoices
      WHERE store_id = ? AND status != 'cancelled'
        AND strftime('%Y-%m', created_at, 'localtime') = strftime('%Y-%m','now','localtime')
      GROUP BY payment_mode ORDER BY amt DESC`,
    [storeId]
  );
  const trend = all(
    `WITH RECURSIVE d(x) AS (
        SELECT date('now','localtime','-13 day')
        UNION ALL SELECT date(x,'+1 day') FROM d WHERE x < date('now','localtime')
     )
     SELECT d.x AS day,
            (SELECT COALESCE(SUM(total),0) FROM invoices i
              WHERE i.store_id = ? AND i.status != 'cancelled' AND date(i.created_at,'localtime') = d.x) AS sales
       FROM d ORDER BY d.x`,
    [storeId]
  );
  return { today, yesterday, month, pieces: pieces.q, stock, due, payments, trend };
}

export function lowStock(storeId, limit = 50) {
  return all(
    `SELECT v.id, v.sku, v.size, v.color, v.stock, p.name, p.low_stock, p.sell_price, p.id pid
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1 AND v.stock <= p.low_stock
      ORDER BY v.stock ASC, p.name ASC LIMIT ?`,
    [storeId, limit]
  );
}

export function topSellers(storeId, days = 30, limit = 8) {
  return all(
    `SELECT ii.name, SUM(ii.qty) qty, SUM(ii.total) amt
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status != 'cancelled'
        AND date(i.created_at,'localtime') >= date('now','localtime', ?)
      GROUP BY ii.name ORDER BY qty DESC LIMIT ?`,
    [storeId, `-${days} day`, limit]
  );
}

export function deadStock(storeId, days = 60, limit = 20) {
  return all(
    `SELECT p.id, p.name, p.category, p.sell_price, SUM(v.stock) units,
            SUM(v.stock * p.cost_price) locked
       FROM products p JOIN variants v ON v.product_id = p.id
      WHERE p.store_id = ? AND p.active = 1
        AND p.id NOT IN (
          SELECT DISTINCT vv.product_id FROM invoice_items ii
            JOIN invoices i ON i.id = ii.invoice_id
            JOIN variants vv ON vv.id = ii.variant_id
           WHERE i.store_id = ? AND date(i.created_at,'localtime') >= date('now','localtime', ?)
        )
      GROUP BY p.id HAVING units > 0
      ORDER BY locked DESC LIMIT ?`,
    [storeId, storeId, `-${days} day`, limit]
  );
}

export function sizeMix(storeId, days = 90) {
  return all(
    `SELECT ii.size, SUM(ii.qty) qty FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status != 'cancelled'
        AND date(i.created_at,'localtime') >= date('now','localtime', ?)
      GROUP BY ii.size ORDER BY qty DESC`,
    [storeId, `-${days} day`]
  );
}

export function gstSummary(storeId, ym) {
  const rows = all(
    `SELECT ii.gst_rate rate, SUM(ii.taxable) taxable, SUM(ii.tax) tax, SUM(ii.total) total
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status != 'cancelled'
        AND strftime('%Y-%m', i.created_at, 'localtime') = ?
      GROUP BY ii.gst_rate ORDER BY ii.gst_rate`,
    [storeId, ym]
  );
  return rows;
}
