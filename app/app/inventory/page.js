import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { inr, inrShort, dateTimeIN } from "@/lib/money";
import { PageHeader, Section, Empty, StockPill } from "@/components/ui";
import { StockAdjust } from "@/components/ProductForms";

export const dynamic = "force-dynamic";

export default async function InventoryPage({ searchParams }) {
  const { store } = await requireSession();
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const view = sp?.view || "low";
  const like = `%${q}%`;

  const filters = {
    low: `AND v.stock <= p.low_stock`,
    out: `AND v.stock <= 0`,
    all: ``,
  };

  const rows = await all(
    `SELECT v.*, p.name, p.low_stock, p.cost_price, p.sell_price, p.category, p.swatch, p.id pid
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1
        ${filters[view] ?? filters.low}
        ${q ? "AND (p.name ILIKE ? OR v.sku ILIKE ? OR v.color ILIKE ? OR p.category ILIKE ?)" : ""}
      ORDER BY v.stock ASC, p.name ASC LIMIT 300`,
    q ? [store.id, like, like, like, like] : [store.id]
  );

  const totals = await get(
    `SELECT COALESCE(SUM(v.stock),0) units,
            COALESCE(SUM(v.stock * p.cost_price),0) cost,
            COALESCE(SUM(v.stock * p.sell_price),0) retail,
            SUM(CASE WHEN v.stock <= 0 THEN 1 ELSE 0 END) outs,
            SUM(CASE WHEN v.stock > 0 AND v.stock <= p.low_stock THEN 1 ELSE 0 END) lows
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1`,
    [store.id]
  );

  const moves = await all(
    `SELECT sm.*, v.size, v.color, v.sku, p.name, u.name uname
       FROM stock_moves sm
       JOIN variants v ON v.id = sm.variant_id
       JOIN products p ON p.id = v.product_id
       LEFT JOIN users u ON u.id = sm.user_id
      WHERE sm.store_id = ? ORDER BY sm.id DESC LIMIT 20`,
    [store.id]
  );

  const tabs = [
    ["low", `Running low (${totals.lows || 0})`],
    ["out", `Out of stock (${totals.outs || 0})`],
    ["all", "Everything"],
  ];

  return (
    <>
      <PageHeader title="Stock" sub={`${totals.units} pieces on hand · ${inrShort(totals.cost)} at cost, ${inrShort(totals.retail)} at retail`}>
        <form className="flex items-center gap-2">
          <input type="hidden" name="view" value={view} />
          <input name="q" defaultValue={q} placeholder="Design, SKU, colour" className="input w-56" />
          <button className="btn btn-ghost">Search</button>
        </form>
      </PageHeader>

      <div className="space-y-5 p-5 sm:p-8">
        <div className="flex flex-wrap gap-2">
          {tabs.map(([k, label]) => (
            <Link
              key={k}
              href={`/app/inventory?view=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-lg border px-3.5 py-2 text-sm font-bold transition ${
                view === k ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-500 hover:border-ink-400"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        <Section
          title={view === "out" ? "Out of stock" : view === "all" ? "All size/colour rows" : "At or below reorder level"}
          sub="Correct a count with + in / − out. Every change is logged."
        >
          {rows.length === 0 ? (
            <Empty
              title={view === "low" ? "Nothing is running low" : view === "out" ? "Nothing is out of stock" : "No stock rows yet"}
              sub={view === "all" ? "Add a design and its sizes to start tracking." : "That is the position you want to be in."}
              action={view === "all" ? <Link href="/app/products/new" className="btn btn-accent">Add a design</Link> : null}
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Design</th><th>SKU</th><th>Size</th><th>Colour</th>
                    <th className="text-right">Stock</th><th className="text-right">Value at cost</th><th className="text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/app/products/${r.pid}`} className="flex items-center gap-2.5">
                          <span className="h-7 w-7 shrink-0 rounded-md ring-1 ring-ink-200" style={{ background: r.swatch }} />
                          <span>
                            <span className="block font-bold hover:underline">{r.name}</span>
                            <span className="block text-xs text-ink-400">{r.category || "—"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="font-mono text-xs text-ink-500">{r.sku}</td>
                      <td><span className="chip bg-ink-100 text-ink-700">{r.size}</span></td>
                      <td>{r.color || "—"}</td>
                      <td className="text-right"><StockPill stock={r.stock} low={r.low_stock} /></td>
                      <td className="num text-right text-ink-500">{inr(r.stock * r.cost_price)}</td>
                      <td className="text-right"><StockAdjust variant={r} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section title="Recent movements" sub="Last 20 stock changes across the shop">
          {moves.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">Nothing recorded yet.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {moves.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {m.name} <span className="text-ink-400">· {m.size}{m.color ? ` · ${m.color}` : ""}</span>
                    </p>
                    <p className="truncate text-xs text-ink-400">
                      <span className="capitalize">{m.kind.replace("-", " ")}</span> · {dateTimeIN(m.created_at)}
                      {m.uname ? ` · ${m.uname}` : ""}{m.ref ? ` · ${m.ref}` : ""}
                    </p>
                  </div>
                  <span className={`num shrink-0 font-extrabold ${m.qty > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {m.qty > 0 ? "+" : ""}{m.qty}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
