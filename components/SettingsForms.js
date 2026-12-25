"use client";

import { useActionState } from "react";
import { updateStoreAction, addStaffAction } from "@/app/actions/settings";
import { STATE_CODES } from "@/lib/constants";
import SubmitButton from "@/components/SubmitButton";

function Flash({ state }) {
  if (!state) return null;
  const err = Boolean(state.error);
  return (
    <p className={`rounded-lg border px-3 py-2 text-sm font-medium ${
      err ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
    }`}>
      {state.error || state.ok}
    </p>
  );
}

export function StoreForm({ store }) {
  const [state, action] = useActionState(updateStoreAction, null);
  return (
    <form action={action} className="space-y-4">
      <Flash state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Shop name (printed on the bill)</label>
          <input name="name" defaultValue={store.name} required className="input" />
        </div>
        <div>
          <label className="label">GSTIN</label>
          <input name="gstin" defaultValue={store.gstin} className="input font-mono uppercase" placeholder="36ABCDE1234F1Z5" />
          <p className="mt-1 text-[0.7rem] text-ink-400">Leave blank if you are not registered — bills then print as plain invoices.</p>
        </div>
        <div>
          <label className="label">Invoice prefix</label>
          <input name="invoice_prefix" defaultValue={store.invoice_prefix} className="input uppercase" maxLength={8} />
          <p className="mt-1 text-[0.7rem] text-ink-400">Bills run as {store.invoice_prefix}/26-27/0001.</p>
        </div>
        <div>
          <label className="label">Phone</label>
          <input name="phone" defaultValue={store.phone} className="input" />
        </div>
        <div>
          <label className="label">Email</label>
          <input name="email" type="email" defaultValue={store.email} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Shop address</label>
          <input name="address" defaultValue={store.address} className="input" placeholder="Shop 4, Nehru Nagar main road" />
        </div>
        <div>
          <label className="label">City</label>
          <input name="city" defaultValue={store.city} className="input" />
        </div>
        <div>
          <label className="label">Pincode</label>
          <input name="pincode" defaultValue={store.pincode} className="input" />
        </div>
        <div>
          <label className="label">State (place of supply)</label>
          <select name="state" defaultValue={store.state} className="select">
            {Object.keys(STATE_CODES).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label">UPI ID</label>
          <input name="upi_id" defaultValue={store.upi_id} className="input" placeholder="shop@okaxis" />
        </div>
      </div>
      <SubmitButton className="btn btn-primary" pendingText="Saving…">Save store details</SubmitButton>
    </form>
  );
}

export function StaffForm() {
  const [state, action] = useActionState(addStaffAction, null);
  return (
    <form action={action} className="space-y-4">
      <Flash state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Name</label>
          <input name="name" required className="input" placeholder="Lakshmi" />
        </div>
        <div>
          <label className="label">Login email</label>
          <input name="email" type="email" required className="input" placeholder="lakshmi@shop.com" />
        </div>
        <div>
          <label className="label">Password</label>
          <input name="password" type="password" required minLength={8} className="input" placeholder="At least 8 characters" />
        </div>
        <div>
          <label className="label">Role</label>
          <select name="role" defaultValue="cashier" className="select">
            <option value="cashier">Cashier — bill and look up stock</option>
            <option value="manager">Manager — also stock and reports</option>
          </select>
        </div>
      </div>
      <SubmitButton className="btn btn-accent" pendingText="Adding…">Add staff login</SubmitButton>
    </form>
  );
}
