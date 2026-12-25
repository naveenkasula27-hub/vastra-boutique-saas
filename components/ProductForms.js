"use client";

import { useActionState, useState } from "react";
import { updateProductAction, addVariantsAction, adjustStockAction } from "@/app/actions/catalog";
import { SIZES, CATEGORIES } from "@/lib/constants";
import SubmitButton from "@/components/SubmitButton";

function Flash({ state }) {
  if (!state) return null;
  if (state.error)
    return <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{state.error}</p>;
  if (state.ok)
    return <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">{state.ok}</p>;
  return null;
}

export function EditProductForm({ product }) {
  const [state, action] = useActionState(updateProductAction, null);
  return (
    <form action={action} className="space-y-4">
      <Flash state={state} />
      <input type="hidden" name="id" value={product.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Name</label>
          <input name="name" defaultValue={product.name} required className="input" />
        </div>
        <div>
          <label className="label">Category</label>
          <input name="category" defaultValue={product.category} list="cats2" className="input" />
          <datalist id="cats2">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label className="label">Brand / supplier</label>
          <input name="brand" defaultValue={product.brand} className="input" />
        </div>
        <div>
          <label className="label">Fabric</label>
          <input name="fabric" defaultValue={product.fabric} className="input" />
        </div>
        <div>
          <label className="label">HSN</label>
          <input name="hsn" defaultValue={product.hsn} className="input" />
        </div>
        <div>
          <label className="label">Cost price</label>
          <input name="cost_price" type="number" step="0.01" min="0" defaultValue={product.cost_price} className="input" />
        </div>
        <div>
          <label className="label">Selling price (incl. GST)</label>
          <input name="sell_price" type="number" step="0.01" min="0" defaultValue={product.sell_price} className="input" />
        </div>
        <div>
          <label className="label">MRP</label>
          <input name="mrp" type="number" step="0.01" min="0" defaultValue={product.mrp} className="input" />
        </div>
        <div>
          <label className="label">GST rate</label>
          <select name="gst_rate" defaultValue={String(product.gst_rate)} className="select">
            {["0", "5", "12", "18"].map((r) => <option key={r} value={r}>{r}%</option>)}
          </select>
        </div>
        <div>
          <label className="label">Low stock alert at</label>
          <input name="low_stock" type="number" min="0" defaultValue={product.low_stock} className="input" />
        </div>
        <div>
          <label className="label">Tile colour</label>
          <input name="swatch" type="color" defaultValue={product.swatch} className="input h-[42px] p-1" />
        </div>
      </div>
      <SubmitButton className="btn btn-primary" pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}

export function AddSizesForm({ productId }) {
  const [state, action] = useActionState(addVariantsAction, null);
  const [sizes, setSizes] = useState([]);
  const toggle = (s) => setSizes((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));

  return (
    <form action={action} className="space-y-4">
      <Flash state={state} />
      <input type="hidden" name="product_id" value={productId} />
      <div>
        <span className="label">Sizes</span>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <button
              key={s} type="button" onClick={() => toggle(s)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-bold transition ${
                sizes.includes(s)
                  ? "border-saffron-400 bg-saffron-100 text-saffron-700"
                  : "border-ink-200 bg-white text-ink-500 hover:border-ink-400"
              }`}
            >{s}</button>
          ))}
        </div>
        {sizes.map((s) => <input key={s} type="hidden" name="sizes" value={s} />)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Colours (comma separated)</label>
          <input name="colors" className="input" placeholder="Maroon, Indigo" />
        </div>
        <div>
          <label className="label">Quantity each</label>
          <input name="qty" type="number" min="0" defaultValue="0" className="input" />
        </div>
      </div>
      <p className="text-xs text-ink-500">
        A size/colour that already exists gets the quantity added to it instead of being duplicated.
      </p>
      <SubmitButton className="btn btn-accent" pendingText="Adding…">Add to the grid</SubmitButton>
    </form>
  );
}

export function StockAdjust({ variant }) {
  const [state, action] = useActionState(adjustStockAction, null);

  return (
    <form action={action} className="flex items-center justify-end gap-1.5">
      <input type="hidden" name="variant_id" value={variant.id} />
      <input
        type="number" name="qty" min="1" defaultValue="1"
        className="input w-16 px-2 py-1 text-center text-sm"
        aria-label="Quantity"
      />
      <button type="submit" name="dir" value="in" className="btn btn-ghost px-2 py-1 text-xs" title="Add stock">
        + in
      </button>
      <button type="submit" name="dir" value="out" className="btn btn-ghost px-2 py-1 text-xs" title="Remove stock">
        − out
      </button>
      {state?.error && <span className="ml-2 text-xs font-semibold text-rose-600">{state.error}</span>}
    </form>
  );
}
