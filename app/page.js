import Link from "next/link";
import CountUp from "@/components/CountUp";
import { currentSession } from "@/lib/auth";

/* ---------------------------------------------------------------
   Fill these in before sharing the site. Nothing else needs editing.
   phone: digits only, with the 91 country code, e.g. "919876543210"
   --------------------------------------------------------------- */
const CONTACT = {
  phone: "",                       // WhatsApp + call button. Empty = buttons hidden.
  email: "",                       // Email button. Empty = button hidden.
  by: "UnityWebWorks",             // Who is behind it, shown under the card.
};

const waLink = (text) =>
  CONTACT.phone ? `https://wa.me/${CONTACT.phone}?text=${encodeURIComponent(text)}` : null;

const features = [
  {
    t: "Size & colour stock that is actually right",
    d: "Every design holds its own grid of sizes and colours. Sell an M in maroon and only that one drops. No more guessing what is left on the rack.",
    icon: "grid",
    tone: "saffron",
  },
  {
    t: "GST bills in about ten seconds",
    d: "Scan or search, pick the size, done. CGST/SGST split, HSN codes and the 5% / 12% apparel slabs are worked out for you. Print or send on WhatsApp.",
    icon: "receipt",
    tone: "rose",
  },
  {
    t: "Low stock told to you, not hidden",
    d: "The fast-moving sizes are flagged before they run out, and the dead stock sitting since last season is listed so you can discount it.",
    icon: "bell",
    tone: "ink",
  },
  {
    t: "Customers remembered",
    d: "Phone number, every past bill, lifetime spend and what they usually buy. Repeat customers get recognised at the counter.",
    icon: "users",
    tone: "saffron",
  },
  {
    t: "Day book that balances",
    d: "Cash, UPI and card totals for the day, bill count, average bill and the staff member who rang it up.",
    icon: "chart",
    tone: "rose",
  },
  {
    t: "Many shops, one login",
    d: "Each boutique gets its own private data. Owners see their store only — which is exactly how a multi-client setup should work.",
    icon: "shield",
    tone: "ink",
  },
];

function Icon({ name, className = "h-6 w-6" }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    receipt: <><path d="M5 3h14v18l-2.5-1.6L14 21l-2-1.6L10 21l-2.5-1.6L5 21z" /><path d="M9 8h6M9 12h6" /></>,
    bell: <><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5 1.5 5h-15S6 13 6 9" /><path d="M10 18a2 2 0 0 0 4 0" /></>,
    users: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M16 5.5a3 3 0 0 1 0 5.8M17 19a5 5 0 0 0-2-4" /></>,
    chart: <><path d="M4 20V10M10 20V5M16 20v-7M22 20H2" /></>,
    shield: <><path d="M12 3l7.5 3v6c0 4.6-3.1 7.9-7.5 9-4.4-1.1-7.5-4.4-7.5-9V6z" /><path d="M9.2 12.2l2 2 3.6-3.8" /></>,
  };
  return <svg viewBox="0 0 24 24" className={className} {...common}>{paths[name]}</svg>;
}

const tones = {
  saffron: "bg-saffron-100 text-saffron-700 ring-saffron-300/60",
  rose: "bg-rose-50 text-rose-600 ring-rose-200",
  ink: "bg-ink-100 text-ink-700 ring-ink-200",
};

export default async function Landing() {
  const session = await currentSession();

  return (
    <main className="min-h-screen">
      {/* ================= NAV ================= */}
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-sm font-extrabold text-saffron-400">
              व
            </span>
            <span className="text-[17px] font-extrabold tracking-tight">
              Vastra<span className="text-ink-400 font-semibold"> · Boutique OS</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-600 md:flex">
            <a href="#features" className="hover:text-ink-900">Features</a>
            <a href="#screens" className="hover:text-ink-900">Inside</a>
            <a href="#demo" className="hover:text-ink-900">Get it set up</a>
            <a href="#faq" className="hover:text-ink-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Link href="/app" className="btn btn-primary">Open dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost">Log in</Link>
                <Link href="/signup" className="btn btn-accent">Start free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-ink-950 text-white glow-saffron glow-rose">
        <div className="absolute inset-0 bg-grid opacity-70" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.05fr_1fr] lg:py-28">
          <div>
            <span className="animate-rise chip bg-white/10 text-saffron-300 ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-saffron-400" />
              Made for Indian clothing boutiques
            </span>
            <h1 className="animate-rise delay-1 mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Your boutique, <span className="text-saffron-400">counted correctly</span> — every size, every bill, every day.
            </h1>
            <p className="animate-rise delay-2 mt-5 max-w-xl text-[1.05rem] leading-relaxed text-ink-300">
              Vastra keeps the stock grid, the GST billing, the customer book and the day&apos;s
              numbers in one place. Built for shops that sell by size and colour, where a register
              and a calculator stopped being enough.
            </p>
            <div className="animate-rise delay-3 mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn btn-accent px-5 py-3 text-[0.95rem]">
                Create your store — free
              </Link>
              <Link href="/login" className="btn px-5 py-3 text-[0.95rem] bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15">
                See the demo store
              </Link>
            </div>
            <div className="animate-rise delay-4 mt-9 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-400">
              <span>✓ No card needed</span>
              <span>✓ Works on the counter laptop</span>
              <span>✓ Your data stays yours</span>
            </div>
          </div>

          {/* floating stat deck */}
          <div className="relative">
            <div className="animate-rise delay-2 card relative overflow-hidden p-5 text-ink-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[0.7rem] font-bold uppercase tracking-widest text-ink-500">Today</p>
                  <p className="mt-1 text-3xl font-extrabold">
                    <CountUp to={48250} prefix="₹" />
                  </p>
                </div>
                <span className="chip bg-emerald-50 text-emerald-700">▲ 18% vs yesterday</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                {[
                  ["Bills", 34],
                  ["Pieces", 61],
                  ["Avg bill", 1419],
                ].map(([k, v], i) => (
                  <div key={k} className="rounded-xl bg-ink-50 p-3">
                    <p className="text-[0.65rem] font-bold uppercase tracking-wider text-ink-500">{k}</p>
                    <p className="mt-0.5 text-lg font-extrabold">
                      <CountUp to={v} prefix={i === 2 ? "₹" : ""} />
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <p className="text-[0.7rem] font-bold uppercase tracking-widest text-ink-500">
                  Collected by
                </p>
                <div className="mt-2 flex h-3 overflow-hidden rounded-full">
                  <div style={{ width: "46%" }} className="bg-saffron-400" />
                  <div style={{ width: "39%" }} className="bg-ink-900" />
                  <div style={{ width: "15%" }} className="bg-rose-400" />
                </div>
                <div className="mt-2 flex justify-between text-[0.7rem] font-semibold text-ink-500">
                  <span>UPI 46%</span><span>Cash 39%</span><span>Card 15%</span>
                </div>
              </div>
              <p className="mt-4 text-[0.65rem] italic text-ink-400">Example with sample data</p>
            </div>

            <div className="animate-floaty absolute -left-5 -top-6 hidden rounded-xl bg-white p-3 shadow-lift sm:block">
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-rose-600">Low stock</p>
              <p className="text-sm font-bold text-ink-900">Anarkali · M · Maroon</p>
              <p className="text-xs text-ink-500">2 left — reorder</p>
            </div>
            <div className="animate-floaty absolute -bottom-7 -right-3 hidden rounded-xl bg-ink-900 p-3 text-white shadow-lift sm:block" style={{ animationDelay: "1.4s" }}>
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-saffron-400">Bill sent</p>
              <p className="text-sm font-bold">INV/26-27/0134 · WhatsApp</p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PROBLEM STRIP ================= */}
      <section className="border-b border-ink-100 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-12 sm:grid-cols-3">
          {[
            ["The register never matches the rack", "Sizes get sold, nobody writes it down, and the stock count is a guess by Saturday."],
            ["Bills written by hand", "No HSN, no tax split, nothing to hand the accountant in March."],
            ["No idea what actually sells", "Which design, which size, which colour — the answer is in someone's memory."],
          ].map(([t, d], i) => (
            <div key={t} className={`animate-rise delay-${i + 1}`}>
              <p className="text-3xl font-extrabold text-ink-200">0{i + 1}</p>
              <h3 className="mt-1 text-[0.95rem] font-bold">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="relative overflow-hidden bg-ink-50 py-20">
        <div className="absolute inset-0 bg-dots opacity-60" />
        <div className="relative mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <span className="chip bg-saffron-100 text-saffron-700">What it does</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Six things a boutique actually needs
            </h2>
            <p className="mt-3 text-ink-500">
              Not a generic retail app with clothing bolted on. Sizes, colours, apparel GST slabs and
              the way an Indian counter actually runs.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <article key={f.t} className={`card card-lift animate-rise delay-${(i % 6) + 1} p-6`}>
                <span className={`grid h-11 w-11 place-items-center rounded-xl ring-1 ${tones[f.tone]}`}>
                  <Icon name={f.icon} />
                </span>
                <h3 className="mt-4 text-[1.02rem] font-bold leading-snug">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{f.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FLOW ================= */}
      <section id="screens" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <span className="chip bg-rose-50 text-rose-600">A day in the shop</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Stock in, sale out, numbers settled
            </h2>
          </div>

          <div className="relative mt-12">
            <svg className="absolute left-0 top-8 hidden h-2 w-full lg:block" preserveAspectRatio="none" viewBox="0 0 1000 8">
              <path d="M10 4 H990" stroke="#d5dae3" strokeWidth="2" className="animate-dash" />
            </svg>
            <div className="grid gap-8 lg:grid-cols-4">
              {[
                ["Add the design", "Name, fabric, HSN, cost and MRP. Then the size grid — S to XXL across every colour, each with its own SKU."],
                ["Take stock in", "What arrived from the supplier goes in against the right size. Every movement is logged with who and when."],
                ["Bill at the counter", "Search by name or SKU, pick the size, apply a discount. GST is split and the invoice number runs in series."],
                ["Read the day", "Sales, payment split, top sellers, what is nearly out, what has not moved in sixty days."],
              ].map(([t, d], i) => (
                <div key={t} className={`animate-rise delay-${i + 1}`}>
                  <span className="relative z-10 grid h-16 w-16 place-items-center rounded-2xl bg-ink-900 text-xl font-extrabold text-saffron-400 shadow-lift">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 font-bold">{t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{d}</p>
                </div>
              ))}
            </div>
          </div>

          {/* drawn mockup */}
          <div className="mt-16 overflow-hidden rounded-2xl border border-ink-200 bg-ink-950 p-3 shadow-lift">
            <div className="flex items-center gap-1.5 px-2 pb-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-saffron-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-3 text-[0.7rem] font-semibold text-ink-400">
                vastra.app / counter — billing
              </span>
            </div>
            <div className="grid gap-3 rounded-xl bg-ink-50 p-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="card p-4">
                <p className="label">Search the rack</p>
                <div className="input flex items-center justify-between text-ink-400">
                  <span>anarkali</span>
                  <span className="chip bg-ink-100 text-ink-600">4 matches</span>
                </div>
                <table className="data mt-3">
                  <thead>
                    <tr><th>Design</th><th>Size</th><th>Colour</th><th className="text-right">Stock</th><th className="text-right">Price</th></tr>
                  </thead>
                  <tbody>
                    {[
                      ["Chanderi Anarkali", "M", "Maroon", 2, "₹2,450"],
                      ["Chanderi Anarkali", "L", "Maroon", 7, "₹2,450"],
                      ["Cotton Anarkali", "S", "Indigo", 0, "₹1,290"],
                      ["Silk Anarkali", "XL", "Emerald", 5, "₹3,890"],
                    ].map((r) => (
                      <tr key={r[0] + r[1]}>
                        <td className="font-semibold">{r[0]}</td>
                        <td><span className="chip bg-ink-100 text-ink-700">{r[1]}</span></td>
                        <td>{r[2]}</td>
                        <td className={`num text-right font-bold ${r[3] === 0 ? "text-rose-600" : r[3] <= 2 ? "text-saffron-600" : "text-emerald-600"}`}>{r[3]}</td>
                        <td className="num text-right font-semibold">{r[4]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card p-4">
                <p className="label">Current bill</p>
                <div className="space-y-2 text-sm">
                  {[["Chanderi Anarkali · L · Maroon", "₹2,450"], ["Silk Dupatta · Free · Gold", "₹890"]].map(([a, b]) => (
                    <div key={a} className="flex items-start justify-between gap-3 border-b border-ink-100 pb-2">
                      <span className="text-ink-700">{a}</span>
                      <span className="num font-semibold">{b}</span>
                    </div>
                  ))}
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {[["Taxable value", "₹2,982.14"], ["CGST 6%", "₹178.93"], ["SGST 6%", "₹178.93"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between text-ink-500"><dt>{k}</dt><dd className="num">{v}</dd></div>
                  ))}
                  <div className="flex justify-between border-t border-ink-200 pt-2 text-base font-extrabold">
                    <dt>Total</dt><dd className="num">₹3,340.00</dd>
                  </div>
                </dl>
                <button className="btn btn-accent mt-4 w-full">Save &amp; print bill</button>
                <p className="mt-3 text-[0.65rem] italic text-ink-400">Example with sample data</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= GET IT SET UP ================= */}
      <section id="demo" className="relative overflow-hidden bg-ink-50 py-20">
        <div className="absolute inset-0 bg-dots opacity-60" />
        <div className="relative mx-auto max-w-5xl px-5">
          <div className="text-center">
            <span className="chip bg-ink-900 text-saffron-400">Get it set up</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Set up for your shop, not sold off a shelf
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-500">
              Your shop gets its own store inside Vastra — your designs, your sizes, your bill
              numbering, your GSTIN. Walk through it first, then decide.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-5">
            {/* what happens */}
            <div className="card animate-rise p-7 lg:col-span-3">
              <h3 className="text-lg font-extrabold">How it goes</h3>
              <ol className="mt-5 space-y-5">
                {[
                  ["A look at the demo shop", "Fifteen minutes. A real shop's worth of designs, stock and bills, so you can see it working rather than read about it."],
                  ["Your stock goes in", "Designs, sizes, colours and opening counts. Bring a list, a notebook photo or an old Excel sheet — whatever you have."],
                  ["Your bill header", "Shop name, address, GSTIN and bill numbering set to your financial year. Print one and check it against your current bill book."],
                  ["Counter staff get logins", "Each person their own. Bills carry the name of whoever made them."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-saffron-400 text-sm font-extrabold text-ink-900">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block font-bold">{t}</span>
                      <span className="mt-0.5 block text-sm text-ink-500">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* talk to us */}
            <div className="card-lift animate-rise delay-2 relative overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 p-7 text-white shadow-lg lg:col-span-2">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-saffron-400/20 blur-3xl" />
              <div className="relative">
                <h3 className="text-lg font-extrabold">Have a look first</h3>
                <p className="mt-2 text-sm text-ink-300">
                  Open the demo shop right now — no form, no card. Or send a message and we will
                  set your shop up with you.
                </p>

                <Link href="/login" className="btn btn-accent mt-6 w-full">
                  Open the demo shop
                </Link>
                <p className="mt-2 text-center text-xs text-ink-400">
                  demo@vastra.app · demo12345
                </p>

                {(waLink("Hello, I run a boutique and would like to see Vastra.") || CONTACT.email) && (
                  <div className="mt-6 space-y-2 border-t border-white/10 pt-6">
                    {waLink("Hello, I run a boutique and would like to see Vastra.") && (
                      <a
                        href={waLink("Hello, I run a boutique and would like to see Vastra.")}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost w-full border-white/20 bg-white/5 text-white hover:bg-white/10"
                      >
                        Message on WhatsApp
                      </a>
                    )}
                    {CONTACT.email && (
                      <a
                        href={`mailto:${CONTACT.email}?subject=Vastra for my boutique`}
                        className="btn btn-ghost w-full border-white/20 bg-white/5 text-white hover:bg-white/10"
                      >
                        Send an email
                      </a>
                    )}
                  </div>
                )}

                <p className="mt-6 text-xs text-ink-400">
                  Built and looked after by {CONTACT.by}.
                </p>
              </div>
            </div>
          </div>

          {/* what is included */}
          <div className="card mt-5 animate-rise delay-3 p-7">
            <h3 className="text-lg font-extrabold">What your shop gets</h3>
            <div className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                "Designs with size &amp; colour grids",
                "GST bills, printed or on WhatsApp",
                "5% and 12% apparel slabs handled",
                "Bill numbering by financial year",
                "Customer book with dues",
                "Low stock and dead stock lists",
                "Day, month and category reports",
                "A login for each counter person",
                "Your data exportable to CSV",
              ].map((x) => (
                <div key={x} className="flex gap-2 text-sm text-ink-600">
                  <span className="mt-0.5 text-saffron-600">✓</span>
                  <span dangerouslySetInnerHTML={{ __html: x }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section id="faq" className="bg-white py-20">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="text-3xl font-extrabold tracking-tight">Questions shop owners ask</h2>
          <div className="mt-8 divide-y divide-ink-100">
            {[
              ["Do I need a barcode scanner?", "No. Searching by design name or SKU is enough. If you already have a scanner it will work — the SKU field accepts scanned input like typed text."],
              ["Is the GST calculated correctly for clothing?", "Prices are treated as GST-inclusive, the way MRP works in a shop. Tax is backed out of the price, and the apparel slabs — 5% up to ₹1,000 a piece and 12% above — are applied per item. Within the state it splits into CGST and SGST."],
              ["Can my staff use it without seeing my profit?", "Yes. A cashier login can bill and look up stock but cannot see cost price, margins or the reports."],
              ["Is my data stuck inside it?", "No. Products, stock, bills and customers all export to CSV whenever you want, and nothing is deleted without you asking."],
              ["Will it work when the internet goes?", "The billing screen keeps working on a bill already open, but saving needs the connection. For shops with a weak line we set it up on the shop's own machine instead."],
            ].map(([q, a], i) => (
              <details key={q} className={`group animate-rise delay-${i + 1} py-4`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                  {q}
                  <span className="shrink-0 text-xl text-ink-300 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-500">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="relative overflow-hidden bg-ink-950 py-20 text-white glow-saffron">
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Set your shop up in ten minutes
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-300">
            Create the store, add a few designs with their sizes, and bill the next customer through
            it. You will know by the end of the day whether it fits.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn btn-accent px-6 py-3">Create your store</Link>
            <Link href="/login" className="btn bg-white/10 px-6 py-3 text-white ring-1 ring-white/20 hover:bg-white/15">
              Log in
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-ink-950 border-t border-white/10 py-8 text-center text-sm text-ink-500">
        Vastra · Boutique Store OS — built by UnityWebWorks
      </footer>
    </main>
  );
}
