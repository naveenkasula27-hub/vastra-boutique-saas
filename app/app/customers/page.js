import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { all } from "@/lib/db";
import { inr, dateIN } from "@/lib/money";
import { PageHeader, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CustomersPage({ searchParams }) {
  const { store } = await requireSession();
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const like = `%${q}%`;

  const rows = await all(
    `SELECT c.*,
            COUNT(i.id) bills,
            COALESCE(SUM(CASE WHEN i.status != 'cancelled' THEN i.total ELSE 0 END),0) spend,
            COALESCE(SUM(CASE WHEN i.status = 'due' THEN i.total - i.paid ELSE 0 END),0) due,
            MAX(i.created_at) last_seen
       FROM customers c LEFT JOIN invoices i ON i.customer_id = c.id
      WHERE c.store_id = ? ${q ? "AND (c.name ILIKE ? OR c.phone ILIKE ?)" : ""}
      GROUP BY c.id ORDER BY spend DESC LIMIT 300`,
    q ? [store.id, like, like] : [store.id]
  );

  const top = rows[0]?.spend || 1;

  return (
    <>
      <PageHeader title="Customers" sub={`${rows.length} on the books`}>
        <form className="flex items-center gap-2">
          <input name="q" defaultValue={q} placeholder="Name or phone" className="input w-56" />
          <button className="btn btn-ghost">Search</button>
        </form>
      </PageHeader>

      <div className="p-5 sm:p-8">
        {rows.length === 0 ? (
          <Empty
            title={q ? "Nobody matched that" : "No customers yet"}
            sub="Add a phone number while billing and the customer is remembered from then on."
            action={<Link href="/app/billing" className="btn btn-accent">Make a bill</Link>}
          />
        ) : (
          <div className="card table-wrap animate-rise">
            <table className="data">
              <thead>
                <tr>
                  <th>Customer</th><th>Phone</th><th className="text-center">Bills</th>
                  <th className="text-right">Lifetime spend</th><th>Share</th>
                  <th className="text-right">Outstanding</th><th>Last visit</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className="font-bold">{c.name}</td>
                    <td className="text-ink-500">{c.phone || "—"}</td>
                    <td className="num text-center">{c.bills}</td>
                    <td className="num text-right font-extrabold">{inr(c.spend)}</td>
                    <td className="w-32">
                      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <div className="h-full rounded-full bg-saffron-400" style={{ width: `${(c.spend / top) * 100}%` }} />
                      </div>
                    </td>
                    <td className={`num text-right ${c.due > 0 ? "font-bold text-rose-600" : "text-ink-400"}`}>
                      {c.due > 0 ? inr(c.due) : "—"}
                    </td>
                    <td className="text-xs text-ink-500">{c.last_seen ? dateIN(c.last_seen) : "—"}</td>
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
