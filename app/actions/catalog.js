"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { all, get, run, tx } from "@/lib/db";
import { requireSession } from "@/lib/auth";

function slugCode(s, n = 3) {
  return (s || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, n)
    .padEnd(n, "X");
}

async function makeSku(storeId, productName, size, color) {
  const base = `${slugCode(productName, 4)}-${slugCode(size, 3)}-${slugCode(color || "NA", 3)}`;
  let sku = base;
  let i = 1;
  while (await get(`SELECT id FROM variants WHERE store_id = ? AND sku = ?`, [storeId, sku])) {
    sku = `${base}-${++i}`;
  }
  return sku;
}

export async function createProductAction(_prev, formData) {
  const { store, user } = await requireSession();
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "The design needs a name." };

  const sell = Number(formData.get("sell_price") || 0);
  const data = {
    category: String(formData.get("category") || ""),
    brand: String(formData.get("brand") || ""),
    hsn: String(formData.get("hsn") || "6109"),
    fabric: String(formData.get("fabric") || ""),
    gst_rate: Number(formData.get("gst_rate") || (sell > 1000 ? 12 : 5)),
    cost_price: Number(formData.get("cost_price") || 0),
    mrp: Number(formData.get("mrp") || sell),
    sell_price: sell,
    low_stock: Number(formData.get("low_stock") || 3),
    swatch: String(formData.get("swatch") || "#1e3a8a"),
  };
  if (sell <= 0) return { error: "Selling price must be more than zero." };

  const sizes = formData.getAll("sizes").map(String);
  const colors = String(formData.get("colors") || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const openingQty = Number(formData.get("opening_qty") || 0);

  const pid = await tx(async () => {
    const r = await run(
      `INSERT INTO products (store_id, name, category, brand, hsn, fabric, gst_rate, cost_price, mrp, sell_price, low_stock, swatch)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        store.id, name, data.category, data.brand, data.hsn, data.fabric, data.gst_rate,
        data.cost_price, data.mrp, data.sell_price, data.low_stock, data.swatch,
      ]
    );
    const id = Number(r.lastInsertRowid);
    const sizeList = sizes.length ? sizes : ["Free"];
    const colorList = colors.length ? colors : [""];
    for (const size of sizeList) {
      for (const color of colorList) {
        const sku = await makeSku(store.id, name, size, color);
        const v = await run(
          `INSERT INTO variants (store_id, product_id, size, color, sku, stock) VALUES (?,?,?,?,?,?)`,
          [store.id, id, size, color, sku, openingQty]
        );
        if (openingQty > 0) {
          await run(
            `INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id) VALUES (?,?,?,?,?,?)`,
            [store.id, Number(v.lastInsertRowid), openingQty, "opening", "Opening stock", user.id]
          );
        }
      }
    }
    return id;
  });

  revalidatePath("/app/products");
  redirect(`/app/products/${pid}`);
}

export async function updateProductAction(_prev, formData) {
  const { store } = await requireSession();
  const id = Number(formData.get("id"));
  const p = await get(`SELECT id FROM products WHERE id = ? AND store_id = ?`, [id, store.id]);
  if (!p) return { error: "Design not found." };

  await run(
    `UPDATE products SET name=?, category=?, brand=?, hsn=?, fabric=?, gst_rate=?, cost_price=?, mrp=?, sell_price=?, low_stock=?, swatch=?
      WHERE id = ? AND store_id = ?`,
    [
      String(formData.get("name") || "").trim(),
      String(formData.get("category") || ""),
      String(formData.get("brand") || ""),
      String(formData.get("hsn") || ""),
      String(formData.get("fabric") || ""),
      Number(formData.get("gst_rate") || 5),
      Number(formData.get("cost_price") || 0),
      Number(formData.get("mrp") || 0),
      Number(formData.get("sell_price") || 0),
      Number(formData.get("low_stock") || 3),
      String(formData.get("swatch") || "#1e3a8a"),
      id,
      store.id,
    ]
  );
  revalidatePath(`/app/products/${id}`);
  revalidatePath("/app/products");
  return { ok: "Saved." };
}

export async function addVariantsAction(_prev, formData) {
  const { store, user } = await requireSession();
  const productId = Number(formData.get("product_id"));
  const product = await get(`SELECT * FROM products WHERE id = ? AND store_id = ?`, [productId, store.id]);
  if (!product) return { error: "Design not found." };

  const sizes = formData.getAll("sizes").map(String);
  const colors = String(formData.get("colors") || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const qty = Number(formData.get("qty") || 0);
  if (!sizes.length) return { error: "Pick at least one size." };

  let added = 0;
  await tx(async () => {
    for (const size of sizes) {
      for (const color of colors.length ? colors : [""]) {
        const existing = await get(
          `SELECT id, stock FROM variants WHERE store_id = ? AND product_id = ? AND size = ? AND color = ?`,
          [store.id, productId, size, color]
        );
        if (existing) {
          if (qty > 0) {
            await run(`UPDATE variants SET stock = stock + ? WHERE id = ?`, [qty, existing.id]);
            await run(
              `INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id) VALUES (?,?,?,?,?,?)`,
              [store.id, existing.id, qty, "purchase", "Stock added", user.id]
            );
          }
        } else {
          const sku = await makeSku(store.id, product.name, size, color);
          const v = await run(
            `INSERT INTO variants (store_id, product_id, size, color, sku, stock) VALUES (?,?,?,?,?,?)`,
            [store.id, productId, size, color, sku, qty]
          );
          added++;
          if (qty > 0) {
            await run(
              `INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id) VALUES (?,?,?,?,?,?)`,
              [store.id, Number(v.lastInsertRowid), qty, "purchase", "New size added", user.id]
            );
          }
        }
      }
    }
  });

  revalidatePath(`/app/products/${productId}`);
  revalidatePath("/app/inventory");
  return { ok: added ? `${added} new size/colour row(s) added.` : "Stock updated." };
}

export async function adjustStockAction(_prev, formData) {
  const { store, user } = await requireSession();
  const variantId = Number(formData.get("variant_id"));
  const dir = String(formData.get("dir") || "in");
  const qty = Math.abs(Number(formData.get("qty") || 0)) * (dir === "out" ? -1 : 1);
  const kind = String(formData.get("kind") || (dir === "out" ? "adjust-out" : "purchase"));
  const note = String(formData.get("note") || "");

  const v = await get(`SELECT * FROM variants WHERE id = ? AND store_id = ?`, [variantId, store.id]);
  if (!v) return { error: "Item not found." };
  if (!qty) return { error: "Enter a quantity." };
  if (v.stock + qty < 0) return { error: `Only ${v.stock} in stock — cannot remove ${Math.abs(qty)}.` };

  await tx(async () => {
    await run(`UPDATE variants SET stock = stock + ? WHERE id = ?`, [qty, variantId]);
    await run(`INSERT INTO stock_moves (store_id, variant_id, qty, kind, note, user_id) VALUES (?,?,?,?,?,?)`, [
      store.id, variantId, qty, kind, note, user.id,
    ]);
  });

  revalidatePath("/app/inventory");
  revalidatePath(`/app/products/${v.product_id}`);
  return { ok: `Stock ${qty > 0 ? "added" : "removed"}.` };
}

export async function deleteVariantAction(formData) {
  const { store } = await requireSession();
  const variantId = Number(formData.get("variant_id"));
  const v = await get(`SELECT * FROM variants WHERE id = ? AND store_id = ?`, [variantId, store.id]);
  if (!v) return;
  const sold = (await get(`SELECT COUNT(*) c FROM invoice_items WHERE variant_id = ?`, [variantId])).c;
  if (sold > 0) {
    await run(`UPDATE variants SET stock = 0 WHERE id = ?`, [variantId]);
  } else {
    await run(`DELETE FROM variants WHERE id = ?`, [variantId]);
  }
  revalidatePath(`/app/products/${v.product_id}`);
}

export async function toggleProductAction(formData) {
  const { store } = await requireSession();
  const id = Number(formData.get("id"));
  await run(`UPDATE products SET active = 1 - active WHERE id = ? AND store_id = ?`, [id, store.id]);
  revalidatePath("/app/products");
  revalidatePath(`/app/products/${id}`);
}

export async function searchVariants(term) {
  const { store } = await requireSession();
  const q = `%${(term || "").trim()}%`;
  if (!term || term.trim().length < 1) return [];
  return await all(
    `SELECT v.id, v.sku, v.size, v.color, v.stock, p.id pid, p.name, p.sell_price, p.mrp, p.gst_rate, p.hsn, p.swatch, p.category
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1
        AND (p.name ILIKE ? OR v.sku ILIKE ? OR p.category ILIKE ? OR v.color ILIKE ? OR v.barcode = ?)
      ORDER BY (v.stock > 0) DESC, p.name, v.size LIMIT 24`,
    [store.id, q, q, q, q, String(term).trim()]
  );
}
