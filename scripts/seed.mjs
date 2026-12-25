/**
 * Creates a demo boutique with designs, stock, customers and 45 days of bills.
 * Run:  npm run seed      (after npm run migrate)
 */
import crypto from "node:crypto";
import "../lib/env.js";
import { pool, all, get, run, tx } from "../lib/db.js";

const EMAIL = "demo@vastra.app";
const PASSWORD = "demo12345";
const SLUG = "meera-boutique-demo";

function hash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Re-runnable: drop the previous demo store. Everything else cascades off it.
const old = await get(`SELECT id FROM stores WHERE slug = ?`, [SLUG]);
if (old) {
  await run(`DELETE FROM invoice_items WHERE store_id = ?`, [old.id]);
  await run(`DELETE FROM stores WHERE id = ?`, [old.id]);
  console.log("Removed the previous demo store.");
}

const store = await get(
  `INSERT INTO stores (name, slug, gstin, phone, email, address, city, state, state_code, pincode, invoice_prefix, upi_id, plan)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
  [
    "Meera Boutique", SLUG, "36ABCDE1234F1Z5", "9000012345", EMAIL,
    "Shop 4, Nehru Nagar Main Road", "Hyderabad", "Telangana", "36", "500018", "MB", "meera@okaxis", "trial",
  ]
);
const storeId = store.id;

await run(`INSERT INTO users (store_id, name, email, phone, password_hash, role) VALUES (?,?,?,?,?,?)`,
  [storeId, "Meera", EMAIL, "9000012345", hash(PASSWORD), "owner"]);
await run(`INSERT INTO users (store_id, name, email, password_hash, role) VALUES (?,?,?,?,?)`,
  [storeId, "Lakshmi", "lakshmi@vastra.app", hash(PASSWORD), "cashier"]);

const owner = (await get(`SELECT id FROM users WHERE store_id = ? AND role = 'owner'`, [storeId])).id;
const cashier = (await get(`SELECT id FROM users WHERE store_id = ? AND role = 'cashier'`, [storeId])).id;

const CATALOGUE = [
  ["Chanderi Silk Anarkali", "Anarkali", "Chanderi silk", 6204, 1450, 2450, 2999, ["S","M","L","XL"], ["Maroon","Indigo","Emerald"], "#9f1239"],
  ["Cotton Printed Kurti", "Kurti", "Cotton", 6206, 380, 749, 899, ["S","M","L","XL","XXL"], ["Mustard","Teal","Black"], "#b45309"],
  ["Kanchi Border Saree", "Saree", "Soft silk", 6211, 2100, 3890, 4500, ["Free"], ["Peacock","Rust","Off-white"], "#047857"],
  ["Georgette Palazzo Set", "Salwar Suit", "Georgette", 6204, 980, 1890, 2299, ["M","L","XL"], ["Lavender","Peach"], "#581c87"],
  ["Bandhani Dupatta", "Dupatta", "Cotton bandhani", 6214, 180, 449, 599, ["Free"], ["Red","Yellow","Green"], "#be123c"],
  ["Rayon Straight Kurta", "Kurti", "Rayon", 6206, 320, 649, 799, ["S","M","L","XL"], ["Navy","Wine"], "#1e3a8a"],
  ["Net Embroidered Lehenga", "Lehenga", "Net", 6204, 4800, 8900, 10500, ["M","L"], ["Pink","Gold"], "#0e7490"],
  ["Linen Office Shirt", "Shirt", "Linen", 6206, 520, 1099, 1299, ["S","M","L","XL"], ["White","Sky"], "#0f172a"],
  ["Kids Festive Set", "Kids Wear", "Cotton silk", 6209, 420, 899, 1099, ["XS","S","M"], ["Orange","Blue"], "#ef9305"],
  ["Silk Blouse Stitched", "Blouse", "Raw silk", 6206, 290, 699, 849, ["S","M","L","XL"], ["Gold","Black"], "#b45309"],
  ["Chikankari Kurti", "Kurti", "Cotton chikan", 6206, 740, 1490, 1799, ["M","L","XL"], ["White","Pista"], "#047857"],
  ["Velvet Festive Gown", "Gown", "Velvet", 6204, 2600, 4790, 5500, ["M","L","XL"], ["Wine","Bottle green"], "#581c87"],
  ["Daily Wear Leggings", "Accessory", "Cotton lycra", 6115, 110, 299, 349, ["S","M","L","XL"], ["Black","Grey","Navy"], "#0f172a"],
  ["Banarasi Silk Saree", "Saree", "Banarasi silk", 6211, 5200, 9450, 11000, ["Free"], ["Royal blue","Maroon"], "#9f1239"],
];

const sku = (name, size, color, n) =>
  `${name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4)}-${size.toUpperCase().slice(0, 3)}-${(color || "NA").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3)}${n ? "-" + n : ""}`;

const variantIds = [];
await tx(async () => {
  for (const [name, category, fabric, hsn, cost, sell, mrp, sizes, colors, swatch] of CATALOGUE) {
    const gst = sell > 1000 ? 12 : 5;
    const p = await get(
      `INSERT INTO products (store_id, name, category, brand, hsn, fabric, gst_rate, cost_price, mrp, sell_price, low_stock, swatch)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
      [storeId, name, category, pick(["Surat wholesale", "Hyderabad local", "Jaipur unit", "Tirupur knit"]),
       String(hsn), fabric, gst, cost, mrp, sell, 3, swatch]
    );
    let n = 0;
    for (const size of sizes) {
      for (const color of colors) {
        const stock = randInt(0, 14);
        const v = await get(
          `INSERT INTO variants (store_id, product_id, size, color, sku, stock) VALUES (?,?,?,?,?,?) RETURNING id`,
          [storeId, p.id, size, color, sku(name, size, color, n++), stock]
        );
        if (stock) {
          await run(
            `INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id, created_at)
             VALUES (?,?,?,?,?,?, now() - INTERVAL '50 days')`,
            [storeId, v.id, stock, "opening", "Opening stock", owner]
          );
        }
        variantIds.push(v.id);
      }
    }
  }
});

const CUSTOMERS = [
  ["Sravani Reddy", "9848011223"], ["Anita Sharma", "9705544332"], ["Kavitha Rao", "9391122334"],
  ["Deepika Jain", "9966554433"], ["Rukmini Devi", "9885566778"], ["Haritha Naidu", "9000998877"],
  ["Farheen Begum", "9701234567"], ["Swapna Kumari", "9949887766"],
];
const custIds = [];
for (const [n, ph] of CUSTOMERS) {
  const c = await get(`INSERT INTO customers (store_id, name, phone) VALUES (?,?,?) RETURNING id`, [storeId, n, ph]);
  custIds.push(c.id);
}

// ---- 45 days of bills -------------------------------------------------
const now = new Date();
const yy = String(now.getFullYear()).slice(2);
const fy = now.getMonth() + 1 >= 4 ? `${yy}-${Number(yy) + 1}` : `${Number(yy) - 1}-${yy}`;

let counter = 0;
for (let dayAgo = 44; dayAgo >= 0; dayAgo--) {
  const isSunday = new Date(Date.now() - dayAgo * 864e5).getDay() === 0;
  const bills = isSunday ? randInt(4, 9) : randInt(1, 6);

  for (let b = 0; b < bills; b++) {
    const chosen = [];
    for (let i = 0; i < randInt(1, 3); i++) {
      const vid = pick(variantIds);
      if (chosen.some((c) => c.v.id === vid)) continue;
      const v = await get(
        `SELECT v.*, p.name, p.hsn, p.gst_rate, p.sell_price
           FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`,
        [vid]
      );
      if (!v || v.stock < 1) continue;
      chosen.push({ v, qty: Math.min(v.stock, randInt(1, 2)) });
    }
    if (!chosen.length) continue;

    const lines = chosen.map((c) => ({ ...c, price: Number(c.v.sell_price), gross: r2(c.v.sell_price * c.qty) }));
    const grossTotal = r2(lines.reduce((s, l) => s + l.gross, 0));
    const discount = Math.random() < 0.35 ? r2(Math.min(grossTotal * 0.1, randInt(50, 400))) : 0;
    const payable = r2(grossTotal - discount);

    let taxable = 0, tax = 0;
    for (const l of lines) {
      const share = grossTotal > 0 ? l.gross / grossTotal : 0;
      l.net = r2(l.gross - discount * share);
      l.taxable = r2(l.net / (1 + Number(l.v.gst_rate) / 100));
      l.tax = r2(l.net - l.taxable);
      taxable = r2(taxable + l.taxable);
      tax = r2(tax + l.tax);
    }
    const cgst = r2(tax / 2), sgst = r2(tax - cgst);
    const mode = pick(["cash", "upi", "upi", "card", "cash", "due"]);
    const status = mode === "due" ? "due" : "paid";
    const number = `MB/${fy}/${String(++counter).padStart(4, "0")}`;
    const minutesAgo = dayAgo * 1440 - randInt(600, 1200);
    const uid = Math.random() < 0.5 ? owner : cashier;
    const customerId = Math.random() < 0.6 ? pick(custIds) : null;

    await tx(async () => {
      const inv = await get(
        `INSERT INTO invoices (store_id, number, customer_id, subtotal, discount, taxable, cgst, sgst, igst, total, paid, payment_mode, status, user_id, created_at)
         VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?, now() - make_interval(mins => ?)) RETURNING id`,
        [storeId, number, customerId, grossTotal, discount, taxable, cgst, sgst, payable,
         status === "due" ? 0 : payable, mode, status, uid, minutesAgo]
      );
      for (const l of lines) {
        await run(
          `INSERT INTO invoice_items (store_id, invoice_id, variant_id, name, sku, size, color, hsn, gst_rate, qty, price, line_discount, taxable, tax, total)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,0,?,?,?)`,
          [storeId, inv.id, l.v.id, l.v.name, l.v.sku, l.v.size, l.v.color, l.v.hsn, l.v.gst_rate,
           l.qty, l.price, l.taxable, l.tax, l.net]
        );
        await run(`UPDATE variants SET stock = stock - ? WHERE id = ?`, [l.qty, l.v.id]);
        await run(
          `INSERT INTO stock_moves (store_id, variant_id, qty, kind, ref, user_id, created_at)
           VALUES (?,?,?,?,?,?, now() - make_interval(mins => ?))`,
          [storeId, l.v.id, -l.qty, "sale", number, uid, minutesAgo]
        );
      }
    });
  }
}

await run(
  `INSERT INTO counters (store_id, key, value) VALUES (?, 'invoice', ?)
   ON CONFLICT (store_id, key) DO UPDATE SET value = EXCLUDED.value`,
  [storeId, counter]
);

// Top a few empty rows back up so the shop is not bare.
for (const vid of variantIds) {
  const v = await get(`SELECT stock FROM variants WHERE id = ?`, [vid]);
  if (v.stock <= 0 && Math.random() < 0.6) {
    const add = randInt(2, 10);
    await run(`UPDATE variants SET stock = stock + ? WHERE id = ?`, [add, vid]);
    await run(
      `INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id, created_at)
       VALUES (?,?,?,?,?,?, now() - INTERVAL '2 days')`,
      [storeId, vid, add, "purchase", "Restocked", owner]
    );
  }
}

const s = await get(
  `SELECT (SELECT COUNT(*) FROM products WHERE store_id = $1) p,
          (SELECT COUNT(*) FROM variants WHERE store_id = $1) v,
          (SELECT COUNT(*) FROM invoices WHERE store_id = $1) i,
          (SELECT COALESCE(SUM(total),0) FROM invoices WHERE store_id = $1) t`,
  [storeId]
);

console.log(`\nDemo store ready — Meera Boutique`);
console.log(`  login     ${EMAIL} / ${PASSWORD}`);
console.log(`  designs   ${s.p}  ·  size rows ${s.v}`);
console.log(`  bills     ${s.i}  ·  billed ₹${Number(s.t).toLocaleString("en-IN")}`);
console.log(`  cashier   lakshmi@vastra.app / ${PASSWORD}\n`);

await pool.end();
