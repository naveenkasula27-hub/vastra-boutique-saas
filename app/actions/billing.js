"use server";

import { revalidatePath } from "next/cache";
import { get, run, tx, nextNumber, all } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { round2, splitInclusive } from "@/lib/money";

/**
 * payload = {
 *   items: [{ variantId, qty, price, discount }],
 *   billDiscount, paymentMode, paid, customer: { name, phone }, note
 * }
 */
export async function createInvoiceAction(payload) {
  const { store, user } = await requireSession();

  const items = Array.isArray(payload?.items) ? payload.items : [];
  if (items.length === 0) return { error: "Add at least one item to the bill." };

  const mode = String(payload.paymentMode || "cash");
  const billDiscount = Math.max(0, Number(payload.billDiscount || 0));
  const note = String(payload.note || "").slice(0, 300);

  // Load and validate every line against live stock.
  const lines = [];
  for (const it of items) {
    const v = await get(
      `SELECT v.*, p.name, p.hsn, p.gst_rate, p.sell_price
         FROM variants v JOIN products p ON p.id = v.product_id
        WHERE v.id = ? AND v.store_id = ?`,
      [Number(it.variantId), store.id]
    );
    if (!v) return { error: "One of the items is no longer in the catalogue." };
    const qty = Math.max(1, Math.floor(Number(it.qty || 1)));
    if (qty > v.stock)
      return { error: `${v.name} · ${v.size}${v.color ? " · " + v.color : ""} — only ${v.stock} left in stock.` };
    const price = Number(it.price ?? v.sell_price);
    const lineDiscount = Math.max(0, Number(it.discount || 0));
    const gross = round2(price * qty - lineDiscount);
    if (gross < 0) return { error: "A line discount is larger than the line itself." };
    lines.push({ v, qty, price, lineDiscount, gross });
  }

  const grossTotal = round2(lines.reduce((s, l) => s + l.gross, 0));
  const discount = Math.min(billDiscount, grossTotal);
  const payable = round2(grossTotal - discount);

  // Spread the bill-level discount across lines by share of value, then split tax out.
  let taxable = 0, tax = 0;
  for (const l of lines) {
    const share = grossTotal > 0 ? l.gross / grossTotal : 0;
    l.net = round2(l.gross - discount * share);
    const sp = splitInclusive(l.net, l.v.gst_rate);
    l.taxable = sp.taxable;
    l.tax = sp.tax;
    taxable = round2(taxable + sp.taxable);
    tax = round2(tax + sp.tax);
  }
  const cgst = round2(tax / 2);
  const sgst = round2(tax - cgst);

  const paid = payload.paid === undefined || payload.paid === null ? payable : Number(payload.paid);
  const status = paid >= payable - 0.01 ? "paid" : "due";

  // Customer (matched on phone within this store)
  let customerId = null;
  const phone = String(payload?.customer?.phone || "").replace(/\s/g, "");
  const cname = String(payload?.customer?.name || "").trim();
  if (phone || cname) {
    const existing = phone ? await get(`SELECT * FROM customers WHERE store_id = ? AND phone = ?`, [store.id, phone]) : null;
    if (existing) {
      customerId = existing.id;
      if (cname && cname !== existing.name)
        await run(`UPDATE customers SET name = ? WHERE id = ?`, [cname, existing.id]);
    } else {
      const r = await run(`INSERT INTO customers (store_id, name, phone) VALUES (?,?,?)`, [
        store.id, cname || "Walk-in", phone,
      ]);
      customerId = Number(r.lastInsertRowid);
    }
  }

  let invoiceId, number;
  try {
    invoiceId = await tx(async () => {
      number = await nextNumber(store.id, "invoice", store.invoice_prefix || "INV");
      const r = await run(
        `INSERT INTO invoices (store_id, number, customer_id, subtotal, discount, taxable, cgst, sgst, igst, total, paid, payment_mode, status, note, user_id)
         VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?,?)`,
        [store.id, number, customerId, grossTotal, discount, taxable, cgst, sgst, payable, paid, mode, status, note, user.id]
      );
      const iid = Number(r.lastInsertRowid);
      for (const l of lines) {
        await run(
          `INSERT INTO invoice_items (store_id, invoice_id, variant_id, name, sku, size, color, hsn, gst_rate, qty, price, line_discount, taxable, tax, total)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            store.id, iid, l.v.id, l.v.name, l.v.sku, l.v.size, l.v.color, l.v.hsn, l.v.gst_rate,
            l.qty, l.price, l.lineDiscount, l.taxable, l.tax, l.net,
          ]
        );
        const upd = await run(`UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?`, [l.qty, l.v.id, l.qty]);
        if (upd.changes !== 1) throw new Error(`STOCK:${l.v.name} ${l.v.size}`);
        await run(`INSERT INTO stock_moves (store_id, variant_id, qty, kind, ref, user_id) VALUES (?,?,?,?,?,?)`, [
          store.id, l.v.id, -l.qty, "sale", number, user.id,
        ]);
      }
      return iid;
    });
  } catch (e) {
    if (String(e.message).startsWith("STOCK:"))
      return { error: `Someone just sold the last of ${String(e.message).slice(6)}. Refresh and try again.` };
    return { error: "Could not save the bill. Nothing was changed." };
  }

  revalidatePath("/app");
  revalidatePath("/app/invoices");
  revalidatePath("/app/inventory");
  return { ok: true, id: invoiceId, number };
}

export async function cancelInvoiceAction(formData) {
  const { store, user } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = await get(`SELECT * FROM invoices WHERE id = ? AND store_id = ?`, [id, store.id]);
  if (!inv || inv.status === "cancelled") return;

  await tx(async () => {
    const items = await all(`SELECT * FROM invoice_items WHERE invoice_id = ?`, [id]);
    for (const it of items) {
      if (!it.variant_id) continue;
      await run(`UPDATE variants SET stock = stock + ? WHERE id = ?`, [it.qty, it.variant_id]);
      await run(`INSERT INTO stock_moves (store_id, variant_id, qty, kind, ref, note, user_id) VALUES (?,?,?,?,?,?,?)`, [
        store.id, it.variant_id, it.qty, "return", inv.number, "Bill cancelled", user.id,
      ]);
    }
    await run(`UPDATE invoices SET status = 'cancelled' WHERE id = ?`, [id]);
  });

  revalidatePath("/app/invoices");
  revalidatePath(`/app/invoices/${id}`);
  revalidatePath("/app");
}

export async function settleDueAction(formData) {
  const { store } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = await get(`SELECT * FROM invoices WHERE id = ? AND store_id = ?`, [id, store.id]);
  if (!inv || inv.status !== "due") return;
  await run(`UPDATE invoices SET paid = total, status = 'paid' WHERE id = ?`, [id]);
  revalidatePath(`/app/invoices/${id}`);
  revalidatePath("/app/invoices");
  revalidatePath("/app");
}
