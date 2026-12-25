export function PageHeader({ title, sub, children }) {
  return (
    <div className="relative overflow-hidden border-b border-ink-100 bg-white">
      <div className="absolute inset-0 bg-dots opacity-50" />
      <div className="relative flex flex-wrap items-end justify-between gap-4 px-5 py-6 sm:px-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">{title}</h1>
          {sub && <p className="mt-1 text-sm text-ink-500">{sub}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

const toneMap = {
  saffron: "bg-saffron-100 text-saffron-700",
  rose: "bg-rose-50 text-rose-600",
  emerald: "bg-emerald-50 text-emerald-700",
  ink: "bg-ink-100 text-ink-700",
};

export function Stat({ label, value, hint, tone = "ink", icon, delay = 1 }) {
  return (
    <div className={`card card-lift animate-rise delay-${delay} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.7rem] font-bold uppercase tracking-widest text-ink-500">{label}</p>
        {icon && <span className={`grid h-8 w-8 place-items-center rounded-lg ${toneMap[tone]}`}>{icon}</span>}
      </div>
      <p className="num mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

export function Empty({ title, sub, action }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <p className="text-base font-bold">{title}</p>
      {sub && <p className="max-w-sm text-sm text-ink-500">{sub}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Section({ title, sub, right, children, className = "" }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[1.05rem] font-extrabold tracking-tight">{title}</h2>
          {sub && <p className="text-xs text-ink-500">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function StockPill({ stock, low = 3 }) {
  const cls =
    stock <= 0
      ? "bg-rose-50 text-rose-700"
      : stock <= low
      ? "bg-saffron-100 text-saffron-700"
      : "bg-emerald-50 text-emerald-700";
  return <span className={`chip ${cls} num`}>{stock}</span>;
}
