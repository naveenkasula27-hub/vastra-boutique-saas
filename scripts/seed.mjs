/**
 * Creates a demo boutique with designs, stock, customers and 45 days of bills.
 * Run:  npm run seed
 */
import crypto from "node:crypto";
import { db, all, get, run, tx } from "../lib/db.js";

const EMAIL = "demo@vastra.app";
const PASSWORD = "demo12345";

function hash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// wipe an earlier demo so the script can be re-run
const old = get(`SELECT id FROM stores WHERE slug = 'meera-boutique-demo'`);
if (old) {
  run(`DELETE FROM stores WHERE id = ?`, [old.id]);
  for (const t of ["products", "variants", "stock_moves", "customers", "invoices", "invoice_items", "counters", "suppliers"]) {
    run(`DELETE FROM ${t} WHERE store_id = ?`, [old.id]);
  }
  console.log("Removed the previous demo store.");
}

const storeId = Number(
  run(
    `INSERT INTO stores (name, slug, gstin, phone, email, address, city, state, state_code, pincode, invoice_prefix, upi_id, plan)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "Meera Boutique", "meera-boutique-demo", "36ABCDE1234F1Z5", "9000012345", EMAIL,
      "Shop 4, Nehru Nagar Main Road", "Hyderabad", "Telangana", "36", "500018", "MB", "meera@okaxis", "trial",
    ]
  ).lastInsertRowid
);

run(`INSERT INTO users (store_id, name, email, phone, password_hash, role) VALUES (?,?,?,?,?,?)`,
  [storeId, "Meera", EMAIL, "9000012345", hash(PASSWORD), "owner"]);
run(`INSERT INTO users (store_id, name, email, password_hash, role) VALUES (?,?,?,?,?)`,
  [storeId, "Lakshmi", "lakshmi@vastra.app", hash(PASSWORD), "cashier"]);

const owner = get(`SELECT id FROM users WHERE store_id = ? AND role = 'owner'`, [storeId]).id;
const cashier = get(`SELECT id FROM users WHERE store_id = ? AND role = 'cashier'`, [storeId]).id;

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
tx(() => {
  for (const [name, category, fabric, hsn, cost, sell, mrp, sizes, colors, swatch] of CATALOGUE) {
    const gst = sell > 1000 ? 12 : 5;
    const pid = Number(
      run(
        `INSERT INTO products (store_id, name, category, brand, hsn, fabric, gst_rate, cost_price, mrp, sell_price, low_stock, swatch)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [storeId, name, category, pick(["Surat wholesale", "Hyderabad local", "Jaipur unit", "Tirupur knit"]),
         String(hsn), fabric, gst, cost, mrp, sell, 3, swatch]
      ).lastInsertRowid
    );
    let n = 0;
    for (const size of sizes) {
      for (const color of colors) {
        const stock = randInt(0, 14);
        const vid = Number(
          run(`INSERT INTO variants (store_id, product_id, size, color, sku, stock) VALUES (?,?,?,?,?,?)`,
            [storeId, pid, size, color, sku(name, size, color, n++), stock]).lastInsertRowid
        );
        if (stock) {
          run(`INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id, created_at)
               VALUES (?,?,?,?,?,?, datetime('now','-50 day'))`,
            [storeId, vid, stock, "opening", "Opening stock", owner]);
        }
        variantIds.push(vid);
      }
    }
  }
});

const CUSTOMERS = [
  ["Sravani Reddy", "9848011223"], ["Anita Sharma", "9705544332"], ["Kavitha Rao", "9391122334"],
  ["Deepika Jain", "9966554433"], ["Rukmini Devi", "9885566778"], ["Haritha Naidu", "9000998877"],
  ["Farheen Begum", "9701234567"], ["Swapna Kumari", "9949887766"],
];
const custIds = CUSTOMERS.map(
  ([n, p]) => Number(run(`INSERT INTO customers (store_id, name, phone) VALUES (?,?,?)`, [storeId, n, p]).lastInsertRowid)
);

// ---- 45 days of bills -------------------------------------------------
let counter = 0;
const fy = (() => {
  const y = new Date().getFullYear(), m = new Date().getMonth() + 1;
  const yy = String(y).slice(2);
  return m >= 4 ? `${yy}-${Number(yy) + 1}` : `${Number(yy) - 1}-${yy}`;
})();

let billsMade = 0;
for (let dayAgo = 44; dayAgo >= 0; dayAgo--) {
  const isSunday = new Date(Date.now() - dayAgo * 864e5).getDay() === 0;
  const bills = isSunday ? randInt(4, 9) : randInt(1, 6);
  for (let b = 0; b < bills; b++) {
    const lineCount = randInt(1, 3);
    const chosen = [];
    for (let i = 0; i < lineCount; i++) {
      const vid = pick(variantIds);
      if (chosen.some((c) => c.vid === vid)) continue;
      const v = get(
        `SELECT v.*, p.name, p.hsn, p.gst_rate, p.sell_price FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`,
        [vid]
      );
      if (!v || v.stock < 1) continue;
      chosen.push({ vid, v, qty: Math.min(v.stock, randInt(1, 2)) });
    }
    if (!chosen.length) continue;

    const lines = chosen.map((c) => {
      const gross = r2(c.v.sell_price * c.qty);
      return { ...c, price: c.v.sell_price, gross };
    });
    const grossTotal = r2(lines.reduce((s, l) => s + l.gross, 0));
    const discount = Math.random() < 0.35 ? r2(Math.min(grossTotal * 0.1, randInt(50, 400))) : 0;
    const payable = r2(grossTotal - discount);

    let taxable = 0, tax = 0;
    for (const l of lines) {
      const share = grossTotal > 0 ? l.gross / grossTotal : 0;
      l.net = r2(l.gross - discount * share);
      l.taxable = r2(l.net / (1 + l.v.gst_rate / 100));
      l.tax = r2(l.net - l.taxable);
      taxable = r2(taxable + l.taxable);
      tax = r2(tax + l.tax);
    }
    const cgst = r2(tax / 2), sgst = r2(tax - cgst);
    const mode = pick(["cash", "upi", "upi", "card", "cash", "due"]);
    const status = mode === "due" ? "due" : "paid";
    const number = `MB/${fy}/${String(++counter).padStart(4, "0")}`;
    const when = `datetime('now','-${dayAgo} day','+${randInt(10, 20)} hour','+${randInt(0, 59)} minute')`;
    const customerId = Math.random() < 0.6 ? pick(custIds) : null;
    const uid = Math.random() < 0.5 ? owner : cashier;

    tx(() => {
      const iid = Number(
        db.prepare(
          `INSERT INTO invoices (store_id, number, customer_id, subtotal, discount, taxable, cgst, sgst, igst, total, paid, payment_mode, status, user_id, created_at)
           VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?, ${when})`
        ).run(storeId, number, customerId, grossTotal, discount, taxable, cgst, sgst, payable,
              status === "due" ? 0 : payable, mode, status, uid).lastInsertRowid
      );
      for (const l of lines) {
        run(
          `INSERT INTO invoice_items (store_id, invoice_id, variant_id, name, sku, size, color, hsn, gst_rate, qty, price, line_discount, taxable, tax, total)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,0,?,?,?)`,
          [storeId, iid, l.v.id, l.v.name, l.v.sku, l.v.size, l.v.color, l.v.hsn, l.v.gst_rate,
           l.qty, l.price, l.taxable, l.tax, l.net]
        );
        run(`UPDATE variants SET stock = stock - ? WHERE id = ?`, [l.qty, l.v.id]);
        db.prepare(
          `INSERT INTO stock_moves (store_id, variant_id, qty, kind, ref, user_id, created_at) VALUES (?,?,?,?,?,?, ${when})`
        ).run(storeId, l.v.id, -l.qty, "sale", number, uid);
      }
      billsMade++;
    });
  }
}

run(`INSERT INTO counters (store_id, key, value) VALUES (?, 'invoice', ?)
     ON CONFLICT(store_id, key) DO UPDATE SET value = excluded.value`, [storeId, counter]);

// top up a few lines so the shop is not empty
for (const vid of variantIds) {
  const v = get(`SELECT stock FROM variants WHERE id = ?`, [vid]);
  if (v.stock <= 0 && Math.random() < 0.6) {
    const add = randInt(2, 10);
    run(`UPDATE variants SET stock = stock + ? WHERE id = ?`, [add, vid]);
    run(`INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id, created_at)
         VALUES (?,?,?,?,?,?, datetime('now','-2 day'))`, [storeId, vid, add, "purchase", "Restocked", owner]);
  }
}

const summary = get(
  `SELECT (SELECT COUNT(*) FROM products WHERE store_id = ?) p,
          (SELECT COUNT(*) FROM variants WHERE store_id = ?) v,
          (SELECT COUNT(*) FROM invoices WHERE store_id = ?) i,
          (SELECT COALESCE(SUM(total),0) FROM invoices WHERE store_id = ?) t`,
  [storeId, storeId, storeId, storeId]
);

console.log(`\nDemo store ready — Meera Boutique`);
console.log(`  login     ${EMAIL} / ${PASSWORD}`);
console.log(`  designs   ${summary.p}  ·  size rows ${summary.v}`);
console.log(`  bills     ${summary.i}  ·  billed ₹${summary.t.toLocaleString("en-IN")}`);
console.log(`  cashier   lakshmi@vastra.app / ${PASSWORD}\n`);
