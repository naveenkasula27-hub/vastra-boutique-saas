"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { searchVariants } from "@/app/actions/catalog";
import { createInvoiceAction } from "@/app/actions/billing";
import { inr, round2, splitInclusive } from "@/lib/money";
import { IconSearch, IconTrash, IconBill } from "@/components/icons";

const MODES = [
  ["cash", "Cash"],
  ["upi", "UPI"],
  ["card", "Card"],
  ["due", "On credit"],
];

export default function Counter({ storeName }) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [cart, setCart] = useState([]);
  const [billDiscount, setBillDiscount] = useState("");
  const [mode, setMode] = useState("cash");
  const [cust, setCust] = useState({ name: "", phone: "" });
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [searching, startSearch] = useTransition();
  const [saving, setSaving] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (term.trim().length === 0) {
        setResults([]);
        return;
      }
      startSearch(async () => {
        try {
          setResults(await searchVariants(term));
        } catch {
          setResults([]);
        }
      });
    }, 220);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F2" || (e.key === "/" && e.target.tagName !== "INPUT")) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function addItem(v) {
    setError("");
    if (v.stock <= 0) {
      setError(`${v.name} · ${v.size} is out of stock.`);
      return;
    }
    setCart((c) => {
      const i = c.findIndex((x) => x.id === v.id);
      if (i >= 0) {
        const next = [...c];
        if (next[i].qty + 1 > v.stock) {
          setError(`Only ${v.stock} of ${v.name} · ${v.size} in stock.`);
          return c;
        }
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [
        ...c,
        {
          id: v.id, name: v.name, sku: v.sku, size: v.size, color: v.color,
          gst_rate: v.gst_rate, price: v.sell_price, stock: v.stock, qty: 1, discount: 0,
        },
      ];
    });
    setTerm("");
    setResults([]);
    searchRef.current?.focus();
  }

  const setLine = (id, patch) => setCart((c) => c.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeLine = (id) => setCart((c) => c.filter((x) => x.id !== id));

  const totals = useMemo(() => {
    const gross = round2(cart.reduce((s, l) => s + (l.price * l.qty - (Number(l.discount) || 0)), 0));
    const disc = Math.min(Math.max(0, Number(billDiscount) || 0), gross);
    const payable = round2(gross - disc);
    let taxable = 0, tax = 0;
    for (const l of cart) {
      const lineGross = l.price * l.qty - (Number(l.discount) || 0);
      const share = gross > 0 ? lineGross / gross : 0;
      const net = round2(lineGross - disc * share);
      const sp = splitInclusive(net, l.gst_rate);
      taxable = round2(taxable + sp.taxable);
      tax = round2(tax + sp.tax);
    }
    return {
      gross, disc, payable, taxable, tax,
      cgst: round2(tax / 2), sgst: round2(tax - round2(tax / 2)),
      pieces: cart.reduce((s, l) => s + l.qty, 0),
    };
  }, [cart, billDiscount]);

  async function save() {
    setError("");
    if (cart.length === 0) return setError("The bill is empty.");
    setSaving(true);
    const res = await createInvoiceAction({
      items: cart.map((l) => ({ variantId: l.id, qty: l.qty, price: l.price, discount: Number(l.discount) || 0 })),
      billDiscount: totals.disc,
      paymentMode: mode,
      paid: mode === "due" ? 0 : totals.payable,
      customer: cust,
      note,
    });
    setSaving(false);
    if (res?.error) return setError(res.error);
    router.push(`/app/invoices/${res.id}?print=1`);
  }

  return (
    <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[1.55fr_1fr] lg:items-start">
      {/* ---------- left: pick items ---------- */}
      <div className="min-w-0 space-y-5">
        <section className="card p-5">
          <div className="flex items-end justify-between gap-3">
            <div className="flex-1">
              <label className="label" htmlFor="search">Find a design, SKU or colour</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">
                  <IconSearch />
                </span>
                <input
                  id="search" ref={searchRef} value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Type a name, scan a code…  (F2)"
                  className="input pl-9"
                  autoComplete="off"
                />
              </div>
            </div>
            <span className="chip bg-ink-100 text-ink-600 mb-1">{searching ? "Looking…" : `${results.length} found`}</span>
          </div>

          {results.length > 0 && (
            <ul className="mt-4 max-h-80 divide-y divide-ink-100 overflow-y-auto rounded-xl border border-ink-100">
              {results.map((v) => (
                <li key={v.id}>
                  <button
                    type="button" onClick={() => addItem(v)}
                    disabled={v.stock <= 0}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-saffron-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-ink-200" style={{ background: v.swatch }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{v.name}</span>
                      <span className="block truncate text-xs text-ink-400">
                        {v.sku} · {v.size}{v.color ? ` · ${v.color}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="num block text-sm font-bold">{inr(v.sell_price)}</span>
                      <span className={`num block text-xs font-semibold ${v.stock <= 0 ? "text-rose-600" : v.stock <= 3 ? "text-saffron-600" : "text-emerald-600"}`}>
                        {v.stock} left
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {term.trim() && !searching && results.length === 0 && (
            <p className="mt-4 rounded-lg bg-ink-50 px-3 py-2.5 text-sm text-ink-500">
              Nothing matched “{term}”. Check the spelling, or add the design first.
            </p>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[1.05rem] font-extrabold tracking-tight">Items on this bill</h2>
            {cart.length > 0 && (
              <button type="button" onClick={() => setCart([])} className="text-xs font-bold text-ink-400 hover:text-rose-600">
                Clear all
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-200 px-5 py-12 text-center">
              <p className="font-bold text-ink-600">Nothing added yet</p>
              <p className="mt-1 text-sm text-ink-400">Search above and click an item to put it on the bill.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Item</th><th className="text-center">Qty</th><th className="text-right">Rate</th>
                    <th className="text-right">Discount</th><th className="text-right">Amount</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((l) => (
                    <tr key={l.id}>
                      <td className="min-w-44">
                        <span className="block font-bold">{l.name}</span>
                        <span className="block text-xs text-ink-400">
                          {l.size}{l.color ? ` · ${l.color}` : ""} · {l.sku} · GST {l.gst_rate}%
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <button type="button" onClick={() => setLine(l.id, { qty: Math.max(1, l.qty - 1) })}
                            className="h-7 w-7 rounded-lg border border-ink-200 font-bold text-ink-600 hover:border-ink-400">−</button>
                          <span className="num w-7 text-center font-bold">{l.qty}</span>
                          <button type="button"
                            onClick={() => l.qty < l.stock ? setLine(l.id, { qty: l.qty + 1 }) : setError(`Only ${l.stock} in stock.`)}
                            className="h-7 w-7 rounded-lg border border-ink-200 font-bold text-ink-600 hover:border-ink-400">+</button>
                        </div>
                      </td>
                      <td className="text-right">
                        <input type="number" min="0" step="0.01" value={l.price}
                          onChange={(e) => setLine(l.id, { price: Number(e.target.value) || 0 })}
                          className="input w-24 px-2 py-1 text-right text-sm" />
                      </td>
                      <td className="text-right">
                        <input type="number" min="0" step="0.01" value={l.discount}
                          onChange={(e) => setLine(l.id, { discount: Number(e.target.value) || 0 })}
                          className="input w-20 px-2 py-1 text-right text-sm" />
                      </td>
                      <td className="num text-right font-extrabold">{inr(l.price * l.qty - (Number(l.discount) || 0))}</td>
                      <td className="text-right">
                        <button type="button" onClick={() => removeLine(l.id)} className="text-ink-300 hover:text-rose-600">
                          <IconTrash />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ---------- right: settle ---------- */}
      <div className="space-y-5 lg:sticky lg:top-5">
        <section className="card overflow-hidden">
          <div className="relative overflow-hidden bg-ink-950 px-5 py-4 text-white glow-saffron">
            <p className="relative text-[0.7rem] font-bold uppercase tracking-widest text-ink-400">Amount payable</p>
            <p className="num relative mt-1 text-4xl font-extrabold">{inr(totals.payable)}</p>
            <p className="relative mt-1 text-xs text-ink-400">
              {totals.pieces} piece{totals.pieces === 1 ? "" : "s"} · {storeName}
            </p>
          </div>

          <div className="space-y-3 p-5">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-500"><dt>Gross</dt><dd className="num">{inr(totals.gross)}</dd></div>
              {totals.disc > 0 && (
                <div className="flex justify-between text-rose-600"><dt>Bill discount</dt><dd className="num">− {inr(totals.disc)}</dd></div>
              )}
              <div className="flex justify-between text-ink-500"><dt>Taxable value</dt><dd className="num">{inr(totals.taxable)}</dd></div>
              <div className="flex justify-between text-ink-500"><dt>CGST</dt><dd className="num">{inr(totals.cgst)}</dd></div>
              <div className="flex justify-between text-ink-500"><dt>SGST</dt><dd className="num">{inr(totals.sgst)}</dd></div>
            </dl>

            <div>
              <label className="label" htmlFor="billdisc">Discount on the whole bill (₹)</label>
              <input id="billdisc" type="number" min="0" step="0.01" value={billDiscount}
                onChange={(e) => setBillDiscount(e.target.value)} placeholder="0" className="input" />
            </div>

            <div>
              <span className="label">Paid by</span>
              <div className="grid grid-cols-4 gap-2">
                {MODES.map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setMode(k)}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                      mode === k ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-500 hover:border-ink-400"
                    }`}>{label}</button>
                ))}
              </div>
              {mode === "due" && (
                <p className="mt-2 rounded-lg bg-saffron-50 px-3 py-2 text-xs font-semibold text-saffron-700">
                  Saved as unpaid. It will show under pending dues until you mark it collected.
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="cname">Customer name</label>
                <input id="cname" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })}
                  className="input" placeholder="Optional" />
              </div>
              <div>
                <label className="label" htmlFor="cphone">Phone</label>
                <input id="cphone" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })}
                  className="input" placeholder="98xxxxxxxx" />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="note">Note on the bill</label>
              <input id="note" value={note} onChange={(e) => setNote(e.target.value)}
                className="input" placeholder="Alteration promised by Friday" />
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>
            )}

            <button type="button" onClick={save} disabled={saving || cart.length === 0}
              className="btn btn-accent w-full py-3 text-[0.95rem]">
              <IconBill /> {saving ? "Saving…" : "Save bill & print"}
            </button>
            <p className="text-center text-[0.7rem] text-ink-400">
              Stock is reduced the moment the bill is saved.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
