"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createProductAction } from "@/app/actions/catalog";
import { SIZES, CATEGORIES } from "@/lib/constants";
import { PageHeader } from "@/components/ui";
import SubmitButton from "@/components/SubmitButton";

const SWATCHES = ["#1e3a8a", "#9f1239", "#047857", "#b45309", "#581c87", "#0f172a", "#be123c", "#0e7490"];

export default function NewProduct() {
  const [state, action] = useActionState(createProductAction, null);
  const [sell, setSell] = useState("");
  const [swatch, setSwatch] = useState(SWATCHES[0]);
  const [sizes, setSizes] = useState(["S", "M", "L", "XL"]);

  const gstGuess = Number(sell) > 1000 ? 12 : 5;

  const toggleSize = (s) =>
    setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <>
      <PageHeader title="Add a design" sub="Fill the design once, then its size and colour grid is created for you.">
        <Link href="/app/products" className="btn btn-ghost">Cancel</Link>
      </PageHeader>

      <form action={action} className="p-5 sm:p-8">
        {state?.error && (
          <p className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {state.error}
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <section className="card p-5">
              <h2 className="text-[1.05rem] font-extrabold tracking-tight">The design</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="name">Name</label>
                  <input id="name" name="name" required className="input" placeholder="Chanderi Silk Anarkali" />
                </div>
                <div>
                  <label className="label" htmlFor="category">Category</label>
                  <input id="category" name="category" list="cats" className="input" placeholder="Anarkali" />
                  <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
                </div>
                <div>
                  <label className="label" htmlFor="brand">Brand / supplier</label>
                  <input id="brand" name="brand" className="input" placeholder="Surat wholesale" />
                </div>
                <div>
                  <label className="label" htmlFor="fabric">Fabric</label>
                  <input id="fabric" name="fabric" className="input" placeholder="Chanderi silk" />
                </div>
                <div>
                  <label className="label" htmlFor="hsn">HSN code</label>
                  <input id="hsn" name="hsn" defaultValue="6204" className="input" />
                  <p className="mt-1 text-[0.7rem] text-ink-400">6204 women&apos;s suits · 6109 t-shirts · 5208 cotton fabric</p>
                </div>
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-[1.05rem] font-extrabold tracking-tight">Sizes &amp; colours</h2>
              <p className="mt-1 text-sm text-ink-500">
                Every size × colour becomes its own row with its own SKU and its own stock count.
              </p>
              <div className="mt-4">
                <span className="label">Sizes stocked</span>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((s) => {
                    const on = sizes.includes(s);
                    return (
                      <button
                        type="button"
                        key={s}
                        onClick={() => toggleSize(s)}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-bold transition ${
                          on
                            ? "border-saffron-400 bg-saffron-100 text-saffron-700"
                            : "border-ink-200 bg-white text-ink-500 hover:border-ink-400"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
                {sizes.map((s) => <input key={s} type="hidden" name="sizes" value={s} />)}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="colors">Colours (comma separated)</label>
                  <input id="colors" name="colors" className="input" placeholder="Maroon, Indigo, Emerald" />
                  <p className="mt-1 text-[0.7rem] text-ink-400">Leave blank if this design has one colour only.</p>
                </div>
                <div>
                  <label className="label" htmlFor="opening_qty">Opening stock per size/colour</label>
                  <input id="opening_qty" name="opening_qty" type="number" min="0" defaultValue="0" className="input" />
                  <p className="mt-1 text-[0.7rem] text-ink-400">You can correct each one afterwards.</p>
                </div>
              </div>
              <p className="mt-4 rounded-lg bg-ink-50 px-3 py-2 text-xs font-semibold text-ink-600">
                {sizes.length || 0} size(s) selected — rows will be created for each colour you list.
              </p>
            </section>
          </div>

          <div className="space-y-5">
            <section className="card p-5">
              <h2 className="text-[1.05rem] font-extrabold tracking-tight">Money</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="label" htmlFor="cost_price">Cost price (per piece)</label>
                  <input id="cost_price" name="cost_price" type="number" step="0.01" min="0" className="input" placeholder="1100" />
                </div>
                <div>
                  <label className="label" htmlFor="sell_price">Selling price (GST inclusive)</label>
                  <input
                    id="sell_price" name="sell_price" type="number" step="0.01" min="0" required
                    className="input" placeholder="2450"
                    value={sell} onChange={(e) => setSell(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="mrp">MRP (printed on tag)</label>
                  <input id="mrp" name="mrp" type="number" step="0.01" min="0" className="input" placeholder="2999" />
                </div>
                <div>
                  <label className="label" htmlFor="gst_rate">GST rate</label>
                  <select id="gst_rate" name="gst_rate" key={gstGuess} defaultValue={String(gstGuess)} className="select">
                    <option value="0">0% — exempt</option>
                    <option value="5">5% — apparel up to ₹1,000</option>
                    <option value="12">12% — apparel above ₹1,000</option>
                    <option value="18">18% — accessories</option>
                  </select>
                  <p className="mt-1 text-[0.7rem] text-ink-400">
                    Suggested {gstGuess}% from the selling price. Change it if your accountant says otherwise.
                  </p>
                </div>
                <div>
                  <label className="label" htmlFor="low_stock">Tell me when stock reaches</label>
                  <input id="low_stock" name="low_stock" type="number" min="0" defaultValue="3" className="input" />
                </div>
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-[1.05rem] font-extrabold tracking-tight">Tile colour</h2>
              <p className="mt-1 text-sm text-ink-500">Just so you can spot it quickly in lists.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SWATCHES.map((c) => (
                  <button
                    key={c} type="button" onClick={() => setSwatch(c)}
                    className={`h-9 w-9 rounded-lg ring-2 transition ${swatch === c ? "ring-saffron-400" : "ring-transparent"}`}
                    style={{ background: c }}
                    aria-label={c}
                  />
                ))}
              </div>
              <input type="hidden" name="swatch" value={swatch} />
            </section>

            <SubmitButton pendingText="Saving…">Save design &amp; create sizes</SubmitButton>
          </div>
        </div>
      </form>
    </>
  );
}
