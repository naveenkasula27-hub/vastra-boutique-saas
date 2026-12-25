import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { dashboard, lowStock, topSellers } from "@/lib/queries";
import { inr, inrShort, dateIN } from "@/lib/money";
import { PageHeader, Stat, Section, Empty, StockPill } from "@/components/ui";
import { IconBill, IconBox, IconChart, IconAlert, IconPlus } from "@/components/icons";

export const dynamic = "force-dynamic";

function Sparkline({ data }) {
  const max = Math.max(1, ...data.map((d) => d.sales));
  const w = 560, h = 120, pad = 4;
  const step = (w - pad * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [pad + i * step, h - pad - (d.sales / max) * (h - pad * 2 - 10)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts.at(-1)[0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbb01c" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fbb01c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#g)" />
      <path d={line} fill="none" stroke="#ef9305" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="2.4" fill="#0f1626" />
      ))}
    </svg>
  );
}

export default async function Dashboard() {
  const { store, user } = await requireSession();
  const [d, low, top] = await Promise.all([
    dashboard(store.id),
    lowStock(store.id, 6),
    topSellers(store.id, 30, 6),
  ]);

  const delta =
    d.yesterday.sales > 0
      ? Math.round(((d.today.sales - d.yesterday.sales) / d.yesterday.sales) * 100)
      : null;

  const payTotal = d.payments.reduce((s, p) => s + p.amt, 0) || 1;
  const payColors = { cash: "#0f1626", upi: "#fbb01c", card: "#e11d48", split: "#10b981", due: "#8492a9" };

  return (
    <>
      <PageHeader
        title={`Good day, ${user.name.split(" ")[0]}`}
        sub={`${store.name} · ${dateIN(new Date().toISOString())}`}
      >
        <Link href="/app/products/new" className="btn btn-ghost"><IconPlus /> Add design</Link>
        <Link href="/app/billing" className="btn btn-accent"><IconBill /> New bill</Link>
      </PageHeader>

      <div className="space-y-5 p-5 sm:p-8">
        {/* stat row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            label="Today's sales"
            value={inr(d.today.sales)}
            hint={
              delta === null
                ? `${d.today.bills} bill${d.today.bills === 1 ? "" : "s"} today`
                : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs yesterday · ${d.today.bills} bills`
            }
            tone="saffron"
            icon={<IconBill />}
            delay={1}
          />
          <Stat
            label="This month"
            value={inr(d.month.sales)}
            hint={`${d.month.bills} bills · ${d.pieces} pieces sold today`}
            tone="emerald"
            icon={<IconChart />}
            delay={2}
          />
          <Stat
            label="Stock on hand"
            value={`${d.stock.units} pcs`}
            hint={`Cost ${inrShort(d.stock.cost)} · retail ${inrShort(d.stock.retail)}`}
            tone="ink"
            icon={<IconBox />}
            delay={3}
          />
          <Stat
            label="Pending dues"
            value={inr(d.due.amt)}
            hint={d.due.n ? `${d.due.n} bill${d.due.n === 1 ? "" : "s"} not fully paid` : "Everything collected"}
            tone={d.due.amt > 0 ? "rose" : "emerald"}
            icon={<IconAlert />}
            delay={4}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Section
            title="Last 14 days"
            sub="Daily sales, including today"
            right={<span className="chip bg-saffron-100 text-saffron-700">{inr(d.trend.reduce((s, t) => s + t.sales, 0))} total</span>}
          >
            <Sparkline data={d.trend} />
            <div className="mt-2 flex justify-between text-[0.7rem] font-semibold text-ink-400">
              <span>{dateIN(d.trend[0]?.day)}</span>
              <span>{dateIN(d.trend.at(-1)?.day)}</span>
            </div>
          </Section>

          <Section title="How customers paid" sub="This month">
            {d.payments.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">No bills this month yet.</p>
            ) : (
              <>
                <div className="flex h-3.5 overflow-hidden rounded-full">
                  {d.payments.map((p) => (
                    <div
                      key={p.payment_mode}
                      style={{ width: `${(p.amt / payTotal) * 100}%`, background: payColors[p.payment_mode] || "#8492a9" }}
                    />
                  ))}
                </div>
                <ul className="mt-4 space-y-2.5">
                  {d.payments.map((p) => (
                    <li key={p.payment_mode} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 capitalize">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: payColors[p.payment_mode] || "#8492a9" }} />
                        {p.payment_mode}
                      </span>
                      <span className="num font-bold">{inr(p.amt)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section
            title="Running low"
            sub="At or below the reorder level you set"
            right={<Link href="/app/inventory" className="text-xs font-bold text-saffron-700 hover:underline">See all</Link>}
          >
            {low.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">Nothing is running low. Good.</p>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>Design</th><th>Size</th><th>Colour</th><th className="text-right">Left</th><th></th></tr>
                  </thead>
                  <tbody>
                    {low.map((r) => (
                      <tr key={r.id}>
                        <td className="font-semibold">{r.name}</td>
                        <td><span className="chip bg-ink-100 text-ink-700">{r.size}</span></td>
                        <td className="text-ink-500">{r.color || "—"}</td>
                        <td className="text-right"><StockPill stock={r.stock} low={r.low_stock} /></td>
                        <td className="text-right">
                          <Link href={`/app/products/${r.pid}`} className="text-xs font-bold text-saffron-700 hover:underline">Add stock</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Selling fastest" sub="Last 30 days, by pieces">
            {top.length === 0 ? (
              <Empty
                title="No sales recorded yet"
                sub="Make your first bill and this fills up on its own."
                action={<Link href="/app/billing" className="btn btn-accent">Start a bill</Link>}
              />
            ) : (
              <ul className="space-y-3">
                {top.map((t, i) => {
                  const max = top[0].qty || 1;
                  return (
                    <li key={t.name}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate font-semibold">
                          <span className="mr-2 text-ink-300">{i + 1}</span>{t.name}
                        </span>
                        <span className="num shrink-0 font-bold">{t.qty} pcs · {inrShort(t.amt)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <div className="h-full rounded-full bg-saffron-400" style={{ width: `${(t.qty / max) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
