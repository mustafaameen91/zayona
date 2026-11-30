"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { NAV, isActive, type NavItem } from "./nav";
import { signOut } from "@/app/login/actions";

export function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const Icon = item.icon;
  const base = "flex items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-[14.5px] transition-colors duration-150";

  if (!item.ready) {
    return (
      <span className={`${base} text-velvet-200/55 cursor-default`} aria-disabled="true">
        <Icon size={18} strokeWidth={1.75} aria-hidden />
        <span className="flex-1">{item.label}</span>
        <span className="text-[11px] text-velvet-200/50">قريباً</span>
      </span>
    );
  }

  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${base} ${active ? "bg-velvet-700 text-white" : "text-velvet-100 hover:bg-velvet-800 hover:text-white"}`}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden className={active ? "text-gold-300" : undefined} />
      <span className="flex-1">{item.label}</span>
    </Link>
  );
}

export function NavGroups({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-col gap-5">
      {NAV.map((group) => (
        <div key={group.label}>
          <p className="px-3 mb-1.5 text-[12px] font-medium text-velvet-200/70">{group.label}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} pathname={pathname} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="flex w-full items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-[14.5px] text-velvet-100 hover:bg-velvet-800 hover:text-white transition-colors duration-150"
      >
        <LogOut size={18} strokeWidth={1.75} aria-hidden />
        تسجيل الخروج
      </button>
    </form>
  );
}

export function Sidebar({ userLabel }: { userLabel: string }) {
  return (
    <aside className="hidden lg:flex fixed inset-y-0 start-0 w-64 flex-col bg-velvet-900 text-white">
      <div className="flex items-center gap-3 px-5 h-16 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark.svg" alt="" width={34} height={34} className="rounded-[9px]" />
        <span className="text-[17px] font-semibold">بورصة زيونة</span>
      </div>
      <nav aria-label="القائمة الرئيسية" className="flex-1 overflow-y-auto px-3 py-3">
        <NavGroups />
      </nav>
      <div className="border-t border-velvet-800 px-3 py-3">
        <p className="px-3 pb-2 text-[12.5px] text-velvet-200/80 truncate" dir="ltr">
          {userLabel}
        </p>
        <SignOutButton />
      </div>
    </aside>
  );
}
