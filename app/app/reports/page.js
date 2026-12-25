import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { all } from "@/lib/db";
import { topSellers, deadStock, sizeMix, gstSummary } from "@/lib/queries";
import { inr, inrShort, round2 } from "@/lib/money";
import { PageHeader, Section, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }) {
  const { store } = await requireSession();
  const sp = await searchParams;
  const now = new Date();
  const ym = sp?.ym || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const top = topSellers(store.id, 30, 10);
  const dead = deadStock(store.id, 60, 10);
  const sizes = sizeMix(store.id, 90);
  const gst = gstSummary(store.id, ym);

  const months = all(
    `SELECT strftime('%Y-%m', created_at, 'localtime') ym,
            COUNT(*) bills, COALESCE(SUM(total),0) sales, COALESCE(SUM(cgst + sgst + igst),0) tax
       FROM invoices WHERE store_id = ? AND status != 'cancelled'
      GROUP BY ym ORDER BY ym DESC LIMIT 12`,
    [store.id]
  );

  const byCategory = all(
    `SELECT COALESCE(NULLIF(p.category,''),'Uncategorised') category,
            SUM(ii.qty) qty, SUM(ii.total) amt
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       LEFT JOIN variants v ON v.id = ii.variant_id
       LEFT JOIN products p ON p.id = v.product_id
      WHERE i.store_id = ? AND i.status != 'cancelled'
      GROUP BY category ORDER BY amt DESC LIMIT 10`,
    [store.id]
  );

  const sizeMax = sizes[0]?.qty || 1;
  const gstTaxable = gst.reduce((s, g) => s + g.taxable, 0);
  const gstTax = gst.reduce((s, g) => s + g.tax, 0);

  return (
    <>
      <PageHeader title="Reports" sub="What sells, what sits, and what the accountant needs." />

      <div className="space-y-5 p-5 sm:p-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Fastest moving" sub="Last 30 days, by pieces sold">
            {top.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">No sales in the last 30 days.</p>
            ) : (
              <ul className="space-y-3">
                {top.map((t, i) => (
                  <li key={t.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-semibold"><span className="mr-2 text-ink-300">{i + 1}</span>{t.name}</span>
                      <span className="num shrink-0 font-bold">{t.qty} pcs · {inrShort(t.amt)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(t.qty / (top[0].qty || 1)) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Not moved in 60 days" sub="Money sitting on the rack — candidates for a discount">
            {dead.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">Everything has sold at least once recently.</p>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>Design</th><th>Category</th><th className="text-right">Pieces</th><th className="text-right">Locked at cost</th></tr>
                  </thead>
                  <tbody>
                    {dead.map((d) => (
                      <tr key={d.id}>
                        <td><Link href={`/app/products/${d.id}`} className="font-bold hover:underline">{d.name}</Link></td>
                        <td className="text-ink-500">{d.category || "—"}</td>
                        <td className="num text-right">{d.units}</td>
                        <td className="num text-right font-bold text-rose-600">{inr(d.locked)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Section title="Size mix" sub="Pieces sold by size, last 90 days">
            {sizes.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">Not enough sales yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {sizes.map((s) => (
                  <li key={s.size} className="flex items-center gap-3">
                    <span className="chip w-14 justify-center bg-ink-100 text-ink-700">{s.size || "—"}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-saffron-400" style={{ width: `${(s.qty / sizeMax) * 100}%` }} />
                    </div>
                    <span className="num w-12 text-right text-sm font-bold">{s.qty}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-ink-400">
              Buy your next lot in this proportion rather than an even spread.
            </p>
          </Section>

          <Section title="Sales by category" sub="All time">
            {byCategory.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">No sales yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>Category</th><th className="text-right">Pieces</th><th className="text-right">Value</th></tr></thead>
                  <tbody>
                    {byCategory.map((c) => (
                      <tr key={c.category}>
                        <td className="font-semibold">{c.category}</td>
                        <td className="num text-right">{c.qty}</td>
                        <td className="num text-right font-bold">{inr(c.amt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>

        <Section
          title="GST summary"
          sub={`Taxable value and tax collected for ${ym}`}
          right={
            <form className="flex items-center gap-2">
              <input type="month" name="ym" defaultValue={ym} className="input w-44" />
              <button className="btn btn-ghost">Show</button>
            </form>
          }
        >
          {gst.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-400">No bills in this month.</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>GST rate</th><th className="text-right">Taxable value</th><th className="text-right">CGST</th><th className="text-right">SGST</th><th className="text-right">Total tax</th><th className="text-right">Invoice value</th></tr>
                </thead>
                <tbody>
                  {gst.map((g) => (
                    <tr key={g.rate}>
                      <td className="font-bold">{g.rate}%</td>
                      <td className="num text-right">{inr(g.taxable)}</td>
                      <td className="num text-right">{inr(round2(g.tax / 2))}</td>
                      <td className="num text-right">{inr(round2(g.tax - round2(g.tax / 2)))}</td>
                      <td className="num text-right">{inr(g.tax)}</td>
                      <td className="num text-right font-bold">{inr(g.total)}</td>
                    </tr>
                  ))}
                  <tr className="bg-ink-50">
                    <td className="font-extrabold">Total</td>
                    <td className="num text-right font-extrabold">{inr(gstTaxable)}</td>
                    <td className="num text-right font-extrabold">{inr(round2(gstTax / 2))}</td>
                    <td className="num text-right font-extrabold">{inr(round2(gstTax - round2(gstTax / 2)))}</td>
                    <td className="num text-right font-extrabold">{inr(gstTax)}</td>
                    <td className="num text-right font-extrabold">{inr(gstTaxable + gstTax)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-ink-400">
            Figures are a working summary for your accountant, not a filed return.
          </p>
        </Section>

        <Section title="Month by month" sub="Last 12 months">
          {months.length === 0 ? (
            <Empty title="No history yet" sub="This fills in as bills are saved." />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Month</th><th className="text-center">Bills</th><th className="text-right">Sales</th><th className="text-right">Tax in it</th></tr></thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={m.ym}>
                      <td className="font-semibold">{m.ym}</td>
                      <td className="num text-center">{m.bills}</td>
                      <td className="num text-right font-bold">{inr(m.sales)}</td>
                      <td className="num text-right text-ink-500">{inr(m.tax)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>
    </>
  );
}
