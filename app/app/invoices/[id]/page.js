import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { inr, dateTimeIN, rupeesInWords, round2 } from "@/lib/money";
import { cancelInvoiceAction, settleDueAction } from "@/app/actions/billing";
import PrintOnLoad from "@/components/PrintOnLoad";
import PrintButton from "@/components/PrintButton";
import { IconWhatsApp } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function InvoiceView({ params, searchParams }) {
  const { store } = await requireSession();
  const { id } = await params;
  const sp = await searchParams;

  const inv = await get(`SELECT * FROM invoices WHERE id = ? AND store_id = ?`, [Number(id), store.id]);
  if (!inv) notFound();

  const items = await all(`SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY id`, [inv.id]);
  const cust = inv.customer_id ? await get(`SELECT * FROM customers WHERE id = ?`, [inv.customer_id]) : null;
  const seller = inv.user_id ? await get(`SELECT name FROM users WHERE id = ?`, [inv.user_id]) : null;

  const taxGroups = Object.values(
    items.reduce((acc, it) => {
      const k = it.gst_rate;
      acc[k] = acc[k] || { rate: k, taxable: 0, tax: 0 };
      acc[k].taxable = round2(acc[k].taxable + it.taxable);
      acc[k].tax = round2(acc[k].tax + it.tax);
      return acc;
    }, {})
  );

  const waText = encodeURIComponent(
    `${store.name}\nBill ${inv.number}\n${items
      .map((i) => `${i.name} ${i.size}${i.color ? " " + i.color : ""} x${i.qty} — ₹${i.total.toFixed(2)}`)
      .join("\n")}\n\nTotal: ₹${inv.total.toFixed(2)}\nThank you!`
  );
  const waLink = cust?.phone
    ? `https://wa.me/91${cust.phone.replace(/\D/g, "").slice(-10)}?text=${waText}`
    : null;

  return (
    <>
      <PrintOnLoad enabled={sp?.print === "1"} />

      {/* toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 bg-white px-5 py-4 sm:px-8">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Bill {inv.number}</h1>
          <p className="text-sm text-ink-500">
            {dateTimeIN(inv.created_at)}
            {seller ? ` · billed by ${seller.name}` : ""}
            {inv.status === "cancelled" ? " · CANCELLED" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/app/invoices" className="btn btn-ghost">All bills</Link>
          {waLink && (
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <IconWhatsApp /> Send on WhatsApp
            </a>
          )}
          {inv.status === "due" && (
            <form action={settleDueAction}>
              <input type="hidden" name="id" value={inv.id} />
              <button className="btn btn-primary">Mark collected</button>
            </form>
          )}
          {inv.status !== "cancelled" && (
            <form action={cancelInvoiceAction}>
              <input type="hidden" name="id" value={inv.id} />
              <button className="btn btn-ghost text-rose-600">Cancel bill</button>
            </form>
          )}
          <PrintButton />
        </div>
      </div>

      {/* the invoice itself */}
      <div className="p-5 sm:p-8">
        <div className="card mx-auto max-w-3xl p-7">
          {inv.status === "cancelled" && (
            <p className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm font-extrabold uppercase tracking-widest text-rose-700">
              Cancelled — stock returned
            </p>
          )}

          <div className="flex flex-wrap items-start justify-between gap-5 border-b border-ink-200 pb-5">
            <div>
              <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-saffron-600">
                {store.gstin ? "Tax Invoice" : "Invoice"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{store.name}</h2>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-500">
                {store.address && <>{store.address}<br /></>}
                {[store.city, store.state, store.pincode].filter(Boolean).join(", ")}
                {store.phone && <><br />Phone: {store.phone}</>}
                {store.gstin && <><br />GSTIN: <span className="font-bold text-ink-700">{store.gstin}</span></>}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Bill number</p>
              <p className="font-mono text-base font-extrabold">{inv.number}</p>
              <p className="mt-2 text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Date</p>
              <p className="font-semibold">{dateTimeIN(inv.created_at)}</p>
              <p className="mt-2 text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Place of supply</p>
              <p className="font-semibold">{store.state} ({store.state_code})</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-5 py-4 text-xs">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Billed to</p>
              <p className="text-sm font-bold">{cust?.name || "Walk-in customer"}</p>
              {cust?.phone && <p className="text-ink-500">{cust.phone}</p>}
            </div>
            <div className="text-right">
              <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Payment</p>
              <p className="text-sm font-bold capitalize">
                {inv.payment_mode === "due" ? "On credit" : inv.payment_mode}
              </p>
              {inv.status === "due" && (
                <p className="font-bold text-rose-600">Outstanding {inr(inv.total - inv.paid)}</p>
              )}
            </div>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>#</th><th>Item</th><th>HSN</th><th className="text-center">Qty</th>
                  <th className="text-right">Rate</th><th className="text-right">Taxable</th>
                  <th className="text-center">GST</th><th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, n) => (
                  <tr key={it.id}>
                    <td className="text-ink-400">{n + 1}</td>
                    <td>
                      <span className="block font-semibold">{it.name}</span>
                      <span className="block text-[0.7rem] text-ink-400">
                        {it.size}{it.color ? ` · ${it.color}` : ""} · {it.sku}
                        {it.line_discount > 0 ? ` · less ${inr(it.line_discount)}` : ""}
                      </span>
                    </td>
                    <td className="font-mono text-xs text-ink-500">{it.hsn}</td>
                    <td className="num text-center">{it.qty}</td>
                    <td className="num text-right">{inr(it.price)}</td>
                    <td className="num text-right text-ink-500">{inr(it.taxable)}</td>
                    <td className="text-center text-xs text-ink-500">{it.gst_rate}%</td>
                    <td className="num text-right font-bold">{inr(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Tax summary</p>
                <table className="data mt-1.5">
                  <thead>
                    <tr><th>Rate</th><th className="text-right">Taxable</th><th className="text-right">CGST</th><th className="text-right">SGST</th></tr>
                  </thead>
                  <tbody>
                    {taxGroups.map((g) => (
                      <tr key={g.rate}>
                        <td>{g.rate}%</td>
                        <td className="num text-right">{inr(g.taxable)}</td>
                        <td className="num text-right">{inr(round2(g.tax / 2))}</td>
                        <td className="num text-right">{inr(round2(g.tax - round2(g.tax / 2)))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Amount in words</p>
                <p className="text-xs font-semibold text-ink-700">{rupeesInWords(inv.total)}</p>
              </div>
              {inv.note && (
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">Note</p>
                  <p className="text-xs text-ink-600">{inv.note}</p>
                </div>
              )}
            </div>

            <dl className="min-w-56 space-y-1.5 text-sm">
              <div className="flex justify-between gap-8 text-ink-500"><dt>Gross</dt><dd className="num">{inr(inv.subtotal)}</dd></div>
              {inv.discount > 0 && (
                <div className="flex justify-between gap-8 text-rose-600"><dt>Discount</dt><dd className="num">− {inr(inv.discount)}</dd></div>
              )}
              <div className="flex justify-between gap-8 text-ink-500"><dt>Taxable value</dt><dd className="num">{inr(inv.taxable)}</dd></div>
              <div className="flex justify-between gap-8 text-ink-500"><dt>CGST</dt><dd className="num">{inr(inv.cgst)}</dd></div>
              <div className="flex justify-between gap-8 text-ink-500"><dt>SGST</dt><dd className="num">{inr(inv.sgst)}</dd></div>
              <div className="mt-1 flex justify-between gap-8 border-t-2 border-ink-900 pt-2 text-lg font-extrabold">
                <dt>Total</dt><dd className="num">{inr(inv.total)}</dd>
              </div>
              <div className="flex justify-between gap-8 text-ink-500"><dt>Received</dt><dd className="num">{inr(inv.paid)}</dd></div>
            </dl>
          </div>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-ink-200 pt-5 text-xs text-ink-400">
            <div className="max-w-xs">
              <p className="font-bold text-ink-600">Terms</p>
              <p className="mt-1 leading-relaxed">
                Exchange within 7 days with this bill, tags intact. No exchange on altered or
                discounted items. Goods once sold are not taken back for refund.
              </p>
            </div>
            <div className="text-right">
              <p className="mb-7">For {store.name}</p>
              <p className="border-t border-ink-300 pt-1">Authorised signatory</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
