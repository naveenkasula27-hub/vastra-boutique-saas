"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, icon, children, exact }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-saffron-400 text-ink-900 shadow-[0_8px_18px_-10px_rgba(239,147,5,0.9)]"
          : "text-ink-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="grid h-5 w-5 place-items-center">{icon}</span>
      {children}
    </Link>
  );
}
