import { all, get } from "./db.js";

/**
 * Timestamps are stored as timestamptz (UTC). A shop's "today" is an Indian
 * calendar day, so every day bucket is taken in Asia/Kolkata, not in UTC —
 * otherwise an evening sale after 5.30pm would land on tomorrow.
 */
const TZ = "Asia/Kolkata";
const LOCAL_DAY = (col) => `((${col}) AT TIME ZONE '${TZ}')::date`;
const TODAY = `((now() AT TIME ZONE '${TZ}')::date)`;
const LOCAL_MONTH = (col) => `to_char((${col}) AT TIME ZONE '${TZ}', 'YYYY-MM')`;
const THIS_MONTH = `to_char(now() AT TIME ZONE '${TZ}', 'YYYY-MM')`;

export async function dashboard(storeId) {
  const [today, yesterday, month, pieces, stock, due, payments, trend] = await Promise.all([
    get(
      `SELECT COUNT(*)::int bills, COALESCE(SUM(total),0) sales
         FROM invoices
        WHERE store_id = ? AND status <> 'cancelled'
          AND ${LOCAL_DAY("created_at")} = ${TODAY}`,
      [storeId]
    ),
    get(
      `SELECT COALESCE(SUM(total),0) sales FROM invoices
        WHERE store_id = ? AND status <> 'cancelled'
          AND ${LOCAL_DAY("created_at")} = ${TODAY} - INTERVAL '1 day'`,
      [storeId]
    ),
    get(
      `SELECT COUNT(*)::int bills, COALESCE(SUM(total),0) sales
         FROM invoices
        WHERE store_id = ? AND status <> 'cancelled'
          AND ${LOCAL_MONTH("created_at")} = ${THIS_MONTH}`,
      [storeId]
    ),
    get(
      `SELECT COALESCE(SUM(ii.qty),0)::int q
         FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
        WHERE i.store_id = ? AND i.status <> 'cancelled'
          AND ${LOCAL_DAY("i.created_at")} = ${TODAY}`,
      [storeId]
    ),
    get(
      `SELECT COALESCE(SUM(v.stock),0)::int units,
              COALESCE(SUM(v.stock * p.cost_price),0) cost,
              COALESCE(SUM(v.stock * p.sell_price),0) retail
         FROM variants v JOIN products p ON p.id = v.product_id
        WHERE v.store_id = ? AND p.active = 1`,
      [storeId]
    ),
    get(
      `SELECT COALESCE(SUM(total - paid),0) amt, COUNT(*)::int n
         FROM invoices WHERE store_id = ? AND status = 'due'`,
      [storeId]
    ),
    all(
      `SELECT payment_mode, COALESCE(SUM(total),0) amt FROM invoices
        WHERE store_id = ? AND status <> 'cancelled'
          AND ${LOCAL_MONTH("created_at")} = ${THIS_MONTH}
        GROUP BY payment_mode ORDER BY amt DESC`,
      [storeId]
    ),
    all(
      `SELECT d::date AS day,
              COALESCE((
                SELECT SUM(i.total) FROM invoices i
                 WHERE i.store_id = ? AND i.status <> 'cancelled'
                   AND ${LOCAL_DAY("i.created_at")} = d::date
              ), 0) AS sales
         FROM generate_series(${TODAY} - INTERVAL '13 day', ${TODAY}, INTERVAL '1 day') d
        ORDER BY d`,
      [storeId]
    ),
  ]);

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
    `SELECT ii.name, SUM(ii.qty)::int qty, SUM(ii.total) amt
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status <> 'cancelled'
        AND ${LOCAL_DAY("i.created_at")} >= ${TODAY} - make_interval(days => ?)
      GROUP BY ii.name ORDER BY qty DESC LIMIT ?`,
    [storeId, days, limit]
  );
}

export function deadStock(storeId, days = 60, limit = 20) {
  return all(
    `SELECT p.id, p.name, p.category, p.sell_price,
            SUM(v.stock)::int units,
            SUM(v.stock * p.cost_price) locked
       FROM products p JOIN variants v ON v.product_id = p.id
      WHERE p.store_id = ? AND p.active = 1
        AND p.id NOT IN (
          SELECT DISTINCT vv.product_id FROM invoice_items ii
            JOIN invoices i ON i.id = ii.invoice_id
            JOIN variants vv ON vv.id = ii.variant_id
           WHERE i.store_id = ?
             AND ${LOCAL_DAY("i.created_at")} >= ${TODAY} - make_interval(days => ?)
        )
      GROUP BY p.id HAVING SUM(v.stock) > 0
      ORDER BY locked DESC LIMIT ?`,
    [storeId, storeId, days, limit]
  );
}

export function sizeMix(storeId, days = 90) {
  return all(
    `SELECT ii.size, SUM(ii.qty)::int qty
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status <> 'cancelled'
        AND ${LOCAL_DAY("i.created_at")} >= ${TODAY} - make_interval(days => ?)
      GROUP BY ii.size ORDER BY qty DESC`,
    [storeId, days]
  );
}

export function gstSummary(storeId, ym) {
  return all(
    `SELECT ii.gst_rate rate, SUM(ii.taxable) taxable, SUM(ii.tax) tax, SUM(ii.total) total
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE i.store_id = ? AND i.status <> 'cancelled'
        AND ${LOCAL_MONTH("i.created_at")} = ?
      GROUP BY ii.gst_rate ORDER BY ii.gst_rate`,
    [storeId, ym]
  );
}

export function monthlyTotals(storeId, limit = 12) {
  return all(
    `SELECT ${LOCAL_MONTH("created_at")} ym,
            COUNT(*)::int bills,
            COALESCE(SUM(total),0) sales,
            COALESCE(SUM(cgst + sgst + igst),0) tax
       FROM invoices WHERE store_id = ? AND status <> 'cancelled'
      GROUP BY ym ORDER BY ym DESC LIMIT ?`,
    [storeId, limit]
  );
}

export function salesByCategory(storeId, limit = 10) {
  return all(
    `SELECT COALESCE(NULLIF(p.category,''),'Uncategorised') category,
            SUM(ii.qty)::int qty, SUM(ii.total) amt
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       LEFT JOIN variants v ON v.id = ii.variant_id
       LEFT JOIN products p ON p.id = v.product_id
      WHERE i.store_id = ? AND i.status <> 'cancelled'
      GROUP BY 1 ORDER BY amt DESC LIMIT ?`,
    [storeId, limit]
  );
}
