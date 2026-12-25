"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import AuthShell from "@/components/AuthShell";
import SubmitButton from "@/components/SubmitButton";

export default function LoginPage() {
  const [state, action] = useActionState(loginAction, null);

  return (
    <AuthShell
      title="Welcome back"
      sub="Log in to your boutique."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="font-bold text-ink-900 underline decoration-saffron-400 decoration-2 underline-offset-2">
            Create your store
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
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@shop.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" />
        </div>
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-ink-200 bg-ink-50 p-3.5">
        <p className="text-[0.7rem] font-bold uppercase tracking-widest text-ink-500">Demo store</p>
        <p className="mt-1 text-sm text-ink-600">
          <span className="font-semibold">demo@vastra.app</span> · password{" "}
          <span className="font-semibold">demo12345</span>
        </p>
        <p className="mt-1 text-xs text-ink-400">Loaded with sample designs, stock and bills.</p>
      </div>
    </AuthShell>
  );
}
