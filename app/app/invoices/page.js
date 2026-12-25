import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { inr, dateTimeIN } from "@/lib/money";
import { PageHeader, Empty } from "@/components/ui";
import { IconBill } from "@/components/icons";

export const dynamic = "force-dynamic";

const statusChip = {
  paid: "bg-emerald-50 text-emerald-700",
  due: "bg-saffron-100 text-saffron-700",
  cancelled: "bg-ink-100 text-ink-500 line-through",
};

export default async function InvoicesPage({ searchParams }) {
  const { store } = await requireSession();
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const status = sp?.status || "";
  const like = `%${q}%`;

  const where = [`i.store_id = ?`];
  const args = [store.id];
  if (q) {
    where.push(`(i.number ILIKE ? OR c.name ILIKE ? OR c.phone ILIKE ?)`);
    args.push(like, like, like);
  }
  if (status) {
    where.push(`i.status = ?`);
    args.push(status);
  }

  const rows = await all(
    `SELECT i.*, c.name cname, c.phone cphone, u.name uname,
            (SELECT COALESCE(SUM(qty),0) FROM invoice_items WHERE invoice_id = i.id) pieces
       FROM invoices i
       LEFT JOIN customers c ON c.id = i.customer_id
       LEFT JOIN users u ON u.id = i.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY i.id DESC LIMIT 200`,
    args
  );

  const sum = (await get(
    `SELECT COALESCE(SUM(total),0) t FROM invoices WHERE store_id = ? AND status != 'cancelled'`,
    [store.id]
  )).t;

  return (
    <>
      <PageHeader title="Bills" sub={`${rows.length} shown · ${inr(sum)} billed all time`}>
        <form className="flex items-center gap-2">
          <input name="q" defaultValue={q} placeholder="Bill no., customer, phone" className="input w-56" />
          <select name="status" defaultValue={status} className="select w-36">
            <option value="">All</option>
            <option value="paid">Paid</option>
            <option value="due">On credit</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className="btn btn-ghost">Filter</button>
        </form>
        <Link href="/app/billing" className="btn btn-accent"><IconBill /> New bill</Link>
      </PageHeader>

      <div className="p-5 sm:p-8">
        {rows.length === 0 ? (
          <Empty
            title={q || status ? "No bills match that" : "No bills yet"}
            sub="Bills you save at the counter appear here with their GST breakdown."
            action={<Link href="/app/billing" className="btn btn-accent">Make the first bill</Link>}
          />
        ) : (
          <div className="card table-wrap animate-rise">
            <table className="data">
              <thead>
                <tr>
                  <th>Bill no.</th><th>When</th><th>Customer</th><th className="text-center">Pieces</th>
                  <th className="text-right">Taxable</th><th className="text-right">GST</th>
                  <th className="text-right">Total</th><th>Paid by</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td className="font-mono text-xs font-bold">{i.number}</td>
                    <td className="whitespace-nowrap text-xs text-ink-500">{dateTimeIN(i.created_at)}</td>
                    <td>
                      <span className="block font-semibold">{i.cname || "Walk-in"}</span>
                      {i.cphone && <span className="block text-xs text-ink-400">{i.cphone}</span>}
                    </td>
                    <td className="num text-center">{i.pieces}</td>
                    <td className="num text-right text-ink-500">{inr(i.taxable)}</td>
                    <td className="num text-right text-ink-500">{inr(i.cgst + i.sgst + i.igst)}</td>
                    <td className="num text-right font-extrabold">{inr(i.total)}</td>
                    <td className="capitalize text-ink-500">{i.payment_mode}</td>
                    <td><span className={`chip ${statusChip[i.status] || ""} capitalize`}>{i.status}</span></td>
                    <td className="text-right">
                      <Link href={`/app/invoices/${i.id}`} className="text-xs font-bold text-saffron-700 hover:underline">Open</Link>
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
