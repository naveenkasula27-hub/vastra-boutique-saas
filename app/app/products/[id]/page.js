import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { inr, dateTimeIN, splitInclusive } from "@/lib/money";
import { PageHeader, Section, StockPill } from "@/components/ui";
import { EditProductForm, AddSizesForm, StockAdjust } from "@/components/ProductForms";
import { deleteVariantAction, toggleProductAction } from "@/app/actions/catalog";

export const dynamic = "force-dynamic";

export default async function ProductDetail({ params }) {
  const { store } = await requireSession();
  const { id } = await params;
  const pid = Number(id);

  const product = await get(`SELECT * FROM products WHERE id = ? AND store_id = ?`, [pid, store.id]);
  if (!product) notFound();

  const variants = await all(
    `SELECT * FROM variants WHERE product_id = ? AND store_id = ? ORDER BY color, 
       CASE size WHEN 'XS' THEN 1 WHEN 'S' THEN 2 WHEN 'M' THEN 3 WHEN 'L' THEN 4
                 WHEN 'XL' THEN 5 WHEN 'XXL' THEN 6 WHEN '3XL' THEN 7 ELSE 8 END`,
    [pid, store.id]
  );
  const moves = await all(
    `SELECT sm.*, v.size, v.color, u.name uname
       FROM stock_moves sm JOIN variants v ON v.id = sm.variant_id
       LEFT JOIN users u ON u.id = sm.user_id
      WHERE v.product_id = ? AND sm.store_id = ?
      ORDER BY sm.id DESC LIMIT 25`,
    [pid, store.id]
  );
  const sold = await get(
    `SELECT COALESCE(SUM(ii.qty),0) qty, COALESCE(SUM(ii.total),0) amt
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
      WHERE ii.variant_id IN (SELECT id FROM variants WHERE product_id = ?) AND i.status != 'cancelled'`,
    [pid]
  );

  const totalStock = variants.reduce((s, v) => s + v.stock, 0);
  const { taxable, tax } = splitInclusive(product.sell_price, product.gst_rate);
  const margin = product.sell_price > 0 ? Math.round(((taxable - product.cost_price) / taxable) * 100) : 0;

  return (
    <>
      <PageHeader title={product.name} sub={`${product.category || "Uncategorised"} · ${product.fabric || "fabric not set"} · HSN ${product.hsn}`}>
        <Link href="/app/products" className="btn btn-ghost">All designs</Link>
        <form action={toggleProductAction}>
          <input type="hidden" name="id" value={product.id} />
          <button className="btn btn-ghost">{product.active ? "Mark discontinued" : "Bring back"}</button>
        </form>
        <Link href={`/app/billing?add=${variants.find((v) => v.stock > 0)?.id || ""}`} className="btn btn-accent">
          Sell this
        </Link>
      </PageHeader>

      <div className="space-y-5 p-5 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["In stock", `${totalStock} pcs`, `${variants.length} size/colour rows`],
            ["Sold all time", `${sold.qty} pcs`, inr(sold.amt)],
            ["Taxable value", inr(taxable), `${product.gst_rate}% GST = ${inr(tax)}`],
            ["Margin on cost", `${margin}%`, `Cost ${inr(product.cost_price)} → ${inr(product.sell_price)}`],
          ].map(([l, v, h], i) => (
            <div key={l} className={`card card-lift animate-rise delay-${i + 1} p-5`}>
              <p className="text-[0.7rem] font-bold uppercase tracking-widest text-ink-500">{l}</p>
              <p className="num mt-2 text-2xl font-extrabold">{v}</p>
              <p className="mt-1 text-xs text-ink-500">{h}</p>
            </div>
          ))}
        </div>

        <Section title="Size &amp; colour grid" sub="Each row holds its own stock. Use + in / − out to correct it.">
          {variants.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">No sizes yet — add them below.</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>SKU</th><th>Size</th><th>Colour</th><th className="text-right">Stock</th><th className="text-right">Adjust</th><th></th></tr>
                </thead>
                <tbody>
                  {variants.map((v) => (
                    <tr key={v.id}>
                      <td className="font-mono text-xs text-ink-500">{v.sku}</td>
                      <td><span className="chip bg-ink-100 text-ink-700">{v.size}</span></td>
                      <td>{v.color || "—"}</td>
                      <td className="text-right"><StockPill stock={v.stock} low={product.low_stock} /></td>
                      <td className="text-right"><StockAdjust variant={v} /></td>
                      <td className="text-right">
                        <form action={deleteVariantAction}>
                          <input type="hidden" name="variant_id" value={v.id} />
                          <button className="text-xs font-bold text-ink-400 hover:text-rose-600">Remove</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Add sizes or colours" sub="Extend the grid as new stock arrives">
            <AddSizesForm productId={product.id} />
          </Section>

          <Section title="Stock movements" sub="Last 25 entries">
            {moves.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-400">Nothing recorded yet.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {moves.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {m.size}{m.color ? ` · ${m.color}` : ""}{" "}
                        <span className="font-normal capitalize text-ink-400">— {m.kind.replace("-", " ")}</span>
                      </p>
                      <p className="truncate text-xs text-ink-400">
                        {dateTimeIN(m.created_at)}{m.uname ? ` · ${m.uname}` : ""}{m.ref ? ` · ${m.ref}` : ""}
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

        <Section title="Design details" sub="Prices, tax and alert level">
          <EditProductForm product={product} />
        </Section>
      </div>
    </>
  );
}
