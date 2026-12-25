"use server";

import { revalidatePath } from "next/cache";
import { get, run } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { STATE_CODES } from "@/lib/constants";

export async function updateStoreAction(_prev, formData) {
  const { store, user } = await requireSession();
  if (user.role !== "owner") return { error: "Only the owner can change store details." };

  const state = String(formData.get("state") || store.state);
  const gstin = String(formData.get("gstin") || "").trim().toUpperCase();
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstin))
    return { error: "That GSTIN does not look valid. It is 15 characters, like 36ABCDE1234F1Z5." };

  await run(
    `UPDATE stores SET name=?, gstin=?, phone=?, email=?, address=?, city=?, state=?, state_code=?, pincode=?, invoice_prefix=?, upi_id=?
      WHERE id = ?`,
    [
      String(formData.get("name") || store.name).trim(),
      gstin,
      String(formData.get("phone") || ""),
      String(formData.get("email") || ""),
      String(formData.get("address") || ""),
      String(formData.get("city") || ""),
      state,
      STATE_CODES[state] || store.state_code,
      String(formData.get("pincode") || ""),
      String(formData.get("invoice_prefix") || "INV").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "INV",
      String(formData.get("upi_id") || ""),
      store.id,
    ]
  );
  revalidatePath("/app/settings");
  revalidatePath("/app");
  return { ok: "Store details saved." };
}

export async function addStaffAction(_prev, formData) {
  const { store, user } = await requireSession();
  if (user.role !== "owner") return { error: "Only the owner can add staff." };

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "cashier");

  if (!name || !email || password.length < 8)
    return { error: "Name, email and a password of at least 8 characters are needed." };
  if (await get(`SELECT id FROM users WHERE email = ?`, [email]))
    return { error: "That email is already used by another login." };

  await run(
    `INSERT INTO users (store_id, name, email, password_hash, role) VALUES (?,?,?,?,?)`,
    [store.id, name, email, hashPassword(password), role === "manager" ? "manager" : "cashier"]
  );
  revalidatePath("/app/settings");
  return { ok: `${name} can now log in as ${role}.` };
}

export async function toggleStaffAction(formData) {
  const { store, user } = await requireSession();
  if (user.role !== "owner") return;
  const id = Number(formData.get("id"));
  if (id === user.id) return;
  await run(`UPDATE users SET active = 1 - active WHERE id = ? AND store_id = ? AND role != 'owner'`, [id, store.id]);
  revalidatePath("/app/settings");
}
