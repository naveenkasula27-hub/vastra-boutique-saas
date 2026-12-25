import Link from "next/link";

export default function AuthShell({ title, sub, children, footer }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <section className="relative hidden overflow-hidden bg-ink-950 p-12 text-white glow-saffron lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-grid opacity-60" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-saffron-400 text-sm font-extrabold text-ink-900">
            व
          </span>
          <span className="font-extrabold tracking-tight">Vastra · Boutique OS</span>
        </Link>
        <div className="relative">
          <h2 className="max-w-md text-3xl font-extrabold leading-tight">
            Every size, every colour, every bill — in one place.
          </h2>
          <ul className="mt-7 space-y-3 text-sm text-ink-300">
            {[
              "Stock held per size and colour, not per design",
              "GST bills with CGST/SGST split and HSN codes",
              "Low stock and dead stock told to you each morning",
              "Customers remembered by phone number",
            ].map((x) => (
              <li key={x} className="flex gap-2.5">
                <span className="mt-0.5 text-saffron-400">✓</span>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-500">Built by UnityWebWorks</p>
      </section>

      <section className="flex items-center justify-center bg-ink-50 px-5 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-7 flex items-center gap-2.5 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-sm font-extrabold text-saffron-400">
              व
            </span>
            <span className="font-extrabold tracking-tight">Vastra</span>
          </Link>
          <div className="card animate-rise p-7">
            <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-ink-500">{sub}</p>
            <div className="mt-6">{children}</div>
          </div>
          <div className="mt-5 text-center text-sm text-ink-500">{footer}</div>
        </div>
      </section>
    </main>
  );
}
