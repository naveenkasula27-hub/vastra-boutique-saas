"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupAction } from "@/app/actions/auth";
import AuthShell from "@/components/AuthShell";
import SubmitButton from "@/components/SubmitButton";
import { STATE_CODES } from "@/lib/constants";

export default function SignupPage() {
  const [state, action] = useActionState(signupAction, null);

  return (
    <AuthShell
      title="Create your store"
      sub="Takes a minute. No card needed."
      footer={
        <>
          Already set up?{" "}
          <Link href="/login" className="font-bold text-ink-900 underline decoration-saffron-400 decoration-2 underline-offset-2">
            Log in
          </Link>
        </>
      }
    >
      <form action={action} className="space-y-4">
        {state?.error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
            {state.error}
          </p>
        )}
        <div>
          <label className="label" htmlFor="storeName">Shop name</label>
          <input id="storeName" name="storeName" required className="input" placeholder="Meera Boutique" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input id="name" name="name" required className="input" placeholder="Naveen" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" name="phone" className="input" placeholder="98xxxxxxxx" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="city">City</label>
            <input id="city" name="city" className="input" placeholder="Hyderabad" />
          </div>
          <div>
            <label className="label" htmlFor="state">State</label>
            <select id="state" name="state" defaultValue="Telangana" className="select">
              {Object.keys(STATE_CODES).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@shop.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" placeholder="At least 8 characters" />
        </div>
        <SubmitButton pendingText="Creating…">Create store &amp; continue</SubmitButton>
        <p className="text-center text-xs text-ink-400">
          GSTIN and invoice settings can be filled in later from Settings.
        </p>
      </form>
    </AuthShell>
  );
}
