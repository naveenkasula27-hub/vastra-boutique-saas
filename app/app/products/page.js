import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { all } from "@/lib/db";
import { inr } from "@/lib/money";
import { PageHeader, Empty, StockPill } from "@/components/ui";
import { IconPlus, IconSearch } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }) {
  const { store } = await requireSession();
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const like = `%${q}%`;

  const rows = await all(
    `SELECT p.*,
            COUNT(v.id) variants,
            COALESCE(SUM(v.stock),0) stock
       FROM products p LEFT JOIN variants v ON v.product_id = p.id
      WHERE p.store_id = ?
        ${q ? "AND (p.name ILIKE ? OR p.category ILIKE ? OR p.brand ILIKE ?)" : ""}
      GROUP BY p.id ORDER BY p.active DESC, p.created_at DESC`,
    q ? [store.id, like, like, like] : [store.id]
  );

  return (
    <>
      <PageHeader title="Designs" sub={`${rows.length} design${rows.length === 1 ? "" : "s"} in the catalogue`}>
        <form className="flex items-center gap-2">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">
              <IconSearch />
            </span>
            <input name="q" defaultValue={q} placeholder="Search name, category, brand" className="input w-64 pl-9" />
          </div>
          <button className="btn btn-ghost">Search</button>
        </form>
        <Link href="/app/products/new" className="btn btn-accent"><IconPlus /> Add design</Link>
      </PageHeader>

      <div className="p-5 sm:p-8">
        {rows.length === 0 ? (
          <Empty
            title={q ? "Nothing matched that" : "No designs yet"}
            sub={q ? "Try a shorter word, or clear the search." : "Add your first design with its sizes and colours — it takes a minute."}
            action={<Link href="/app/products/new" className="btn btn-accent">Add your first design</Link>}
          />
        ) : (
          <div className="card table-wrap animate-rise">
            <table className="data">
              <thead>
                <tr>
                  <th>Design</th>
                  <th>Category</th>
                  <th className="text-right">Cost</th>
                  <th className="text-right">Selling</th>
                  <th className="text-center">GST</th>
                  <th className="text-center">Sizes</th>
                  <th className="text-right">In stock</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className={p.active ? "" : "opacity-55"}>
                    <td>
                      <Link href={`/app/products/${p.id}`} className="flex items-center gap-3">
                        <span className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-ink-200" style={{ background: p.swatch }} />
                        <span>
                          <span className="block font-bold hover:underline">{p.name}</span>
                          <span className="block text-xs text-ink-400">
                            {p.brand || "—"}{p.fabric ? ` · ${p.fabric}` : ""}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-ink-500">{p.category || "—"}</td>
                    <td className="num text-right text-ink-500">{inr(p.cost_price)}</td>
                    <td className="num text-right font-bold">{inr(p.sell_price)}</td>
                    <td className="text-center"><span className="chip bg-ink-100 text-ink-600">{p.gst_rate}%</span></td>
                    <td className="num text-center text-ink-500">{p.variants}</td>
                    <td className="text-right"><StockPill stock={p.stock} low={p.low_stock} /></td>
                    <td className="text-right">
                      <Link href={`/app/products/${p.id}`} className="text-xs font-bold text-saffron-700 hover:underline">Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
