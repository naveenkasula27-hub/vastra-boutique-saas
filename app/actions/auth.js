"use server";

import { redirect } from "next/navigation";
import { get, run, tx } from "@/lib/db";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { STATE_CODES } from "@/lib/constants";

export async function signupAction(_prev, formData) {
  const storeName = String(formData.get("storeName") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const state = String(formData.get("state") || "Telangana").trim();
  const password = String(formData.get("password") || "");

  if (!storeName || !name || !email || password.length < 8)
    return { error: "Shop name, your name, a valid email and a password of at least 8 characters are needed." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "That email does not look right." };

  if (await get(`SELECT id FROM users WHERE email = ?`, [email]))
    return { error: "An account with this email already exists. Log in instead." };

  let slug = storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "shop";
  let n = 1;
  while (await get(`SELECT id FROM stores WHERE slug = ?`, [slug])) slug = `${slug}-${++n}`;

  const storeId = await tx(async () => {
    const s = await run(
      `INSERT INTO stores (name, slug, phone, city, state, state_code, invoice_prefix)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [storeName, slug, phone, city, state, STATE_CODES[state] || "36", "INV"]
    );
    const sid = Number(s.lastInsertRowid);
    await run(
      `INSERT INTO users (store_id, name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?, 'owner')`,
      [sid, name, email, phone, hashPassword(password)]
    );
    return sid;
  });

  const user = await get(`SELECT id FROM users WHERE store_id = ? AND email = ?`, [storeId, email]);
  await createSession(user.id);
  redirect("/app");
}

export async function loginAction(_prev, formData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const user = await get(`SELECT * FROM users WHERE email = ? AND active = 1`, [email]);
  if (!user || !verifyPassword(password, user.password_hash))
    return { error: "Email or password is wrong." };
  await createSession(user.id);
  redirect("/app");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
