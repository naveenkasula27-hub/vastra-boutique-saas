import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import NavLink from "@/components/NavLink";
import { get } from "@/lib/db";
import {
  IconHome, IconBill, IconTag, IconBox, IconUsers, IconChart, IconCog, IconDoc,
} from "@/components/icons";

export default async function AppLayout({ children }) {
  const { user, store } = await requireSession();

  const low = (await get(
    `SELECT COUNT(*) c FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.store_id = ? AND p.active = 1 AND v.stock <= p.low_stock`,
    [store.id]
  )).c;

  const nav = [
    { href: "/app", label: "Dashboard", icon: <IconHome />, exact: true },
    { href: "/app/billing", label: "New bill", icon: <IconBill /> },
    { href: "/app/products", label: "Designs", icon: <IconTag /> },
    { href: "/app/inventory", label: "Stock", icon: <IconBox />, badge: low || null },
    { href: "/app/invoices", label: "Bills", icon: <IconDoc /> },
    { href: "/app/customers", label: "Customers", icon: <IconUsers /> },
    { href: "/app/reports", label: "Reports", icon: <IconChart /> },
    { href: "/app/settings", label: "Settings", icon: <IconCog /> },
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      {/* sidebar */}
      <aside className="relative hidden overflow-hidden bg-ink-950 p-4 lg:block">
        <div className="absolute inset-0 bg-grid opacity-50" />
        <div className="sticky top-4">
          <Link href="/app" className="relative flex items-center gap-2.5 px-2 py-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-saffron-400 text-sm font-extrabold text-ink-900">
              व
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-white">Vastra</span>
          </Link>

          <div className="relative mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="truncate text-[0.8rem] font-bold text-white">{store.name}</p>
            <p className="truncate text-[0.7rem] text-ink-400">
              {store.city ? store.city + ", " : ""}{store.state}
            </p>
          </div>

          <nav className="relative mt-4 space-y-1">
            {nav.map((n) => (
              <div key={n.href} className="relative">
                <NavLink href={n.href} icon={n.icon} exact={n.exact}>
                  <span className="flex-1">{n.label}</span>
                </NavLink>
                {n.badge ? (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-rose-500 px-2 py-0.5 text-[0.65rem] font-extrabold text-white">
                    {n.badge}
                  </span>
                ) : null}
              </div>
            ))}
          </nav>

          <div className="relative mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="truncate text-[0.8rem] font-bold text-white">{user.name}</p>
            <p className="truncate text-[0.7rem] capitalize text-ink-400">{user.role}</p>
            <form action={logoutAction} className="mt-2">
              <button className="text-[0.75rem] font-bold text-saffron-400 hover:underline">Log out</button>
            </form>
          </div>
        </div>
      </aside>

      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center gap-3 overflow-x-auto border-b border-ink-100 bg-white px-4 py-2.5 lg:hidden">
        <Link href="/app" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-900 text-xs font-extrabold text-saffron-400">
          व
        </Link>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="shrink-0 text-sm font-semibold text-ink-600">
            {n.label}
          </Link>
        ))}
      </div>

      <main className="min-w-0 bg-ink-50">{children}</main>
    </div>
  );
}
