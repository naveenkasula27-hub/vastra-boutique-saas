/** Creates the schema on whatever DATABASE_URL points at. Safe to re-run. */
import fs from "node:fs";
import path from "node:path";
import "../lib/env.js";
import { pool } from "../lib/db.js";

const sql = fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
await pool.query(sql);

const { rows } = await pool.query(
  `SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' ORDER BY table_name`
);
console.log("Schema is up to date. Tables:");
for (const r of rows) console.log("  ·", r.table_name);
await pool.end();
