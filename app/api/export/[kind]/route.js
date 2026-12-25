import { all } from "@/lib/db";
import { currentSession } from "@/lib/auth";

function csv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\r\n");
}

export async function GET(_req, { params }) {
  const session = await currentSession();
  if (!session) return new Response("Not logged in", { status: 401 });
  const { kind } = await params;
  const sid = session.store.id;

  let rows = [];
  if (kind === "products") {
    rows = await all(
      `SELECT p.name, p.category, p.brand, p.fabric, p.hsn, p.gst_rate, p.cost_price, p.mrp, p.sell_price,
              v.sku, v.size, v.color, v.stock
         FROM products p JOIN variants v ON v.product_id = p.id
        WHERE p.store_id = ? ORDER BY p.name, v.size`,
      [sid]
    );
  } else if (kind === "invoices") {
    rows = await all(
      `SELECT i.number, i.created_at, c.name AS customer, c.phone, i.subtotal, i.discount,
              i.taxable, i.cgst, i.sgst, i.total, i.paid, i.payment_mode, i.status
         FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id
        WHERE i.store_id = ? ORDER BY i.id`,
      [sid]
    );
  } else if (kind === "items") {
    rows = await all(
      `SELECT i.number, i.created_at, ii.name, ii.sku, ii.size, ii.color, ii.hsn, ii.gst_rate,
              ii.qty, ii.price, ii.line_discount, ii.taxable, ii.tax, ii.total
         FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
        WHERE ii.store_id = ? ORDER BY i.id, ii.id`,
      [sid]
    );
  } else if (kind === "customers") {
    rows = await all(`SELECT name, phone, email, created_at FROM customers WHERE store_id = ? ORDER BY name`, [sid]);
  } else {
    return new Response("Unknown export", { status: 404 });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${session.store.slug}-${kind}-${stamp}.csv"`,
    },
  });
}
