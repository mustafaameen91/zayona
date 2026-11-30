"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { NAV, isActive, type NavItem } from "./nav";
import { signOut } from "@/app/login/actions";
import { Mark } from "./Mark";

export function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const Icon = item.icon;
  const base = "flex items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-[14.5px] transition-colors duration-150";

  if (!item.ready) {
    return (
      <span className={`${base} text-ink-faint/60 cursor-default`} aria-disabled="true">
        <Icon size={18} strokeWidth={1.75} aria-hidden />
        <span className="flex-1">{item.label}</span>
        <span className="text-[11px]">قريباً</span>
      </span>
    );
  }

  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${base} ${active ? "bg-velvet-100 font-semibold text-velvet-900" : "text-ink-soft hover:bg-ground hover:text-ink"}`}
    >
      <Icon size={18} strokeWidth={active ? 2.1 : 1.75} aria-hidden className={active ? "text-velvet-900" : "text-ink-faint"} />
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
          <p className="px-3 mb-1.5 text-[11.5px] font-medium text-ink-faint">{group.label}</p>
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
        className="flex w-full items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-[14.5px] text-ink-soft hover:bg-overdue-soft hover:text-overdue transition-colors duration-150"
      >
        <LogOut size={18} strokeWidth={1.75} aria-hidden />
        تسجيل الخروج
      </button>
    </form>
  );
}

export function Sidebar({ userLabel }: { userLabel: string }) {
  return (
    <aside className="hidden lg:flex fixed inset-y-0 start-0 w-64 flex-col bg-panel border-e border-line">
      <div className="flex items-center gap-3 px-5 h-[72px] shrink-0">
        <Mark />
        <span className="text-[17px] font-semibold text-ink">بورصة زيونة</span>
      </div>
      <nav aria-label="القائمة الرئيسية" className="flex-1 overflow-y-auto px-3 py-2">
        <NavGroups />
      </nav>
      <div className="m-3 rounded-[var(--radius-control)] bg-ground p-3">
        <div className="flex items-center gap-2.5 px-1 pb-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-velvet-900 text-[13px] font-semibold uppercase text-white">{userLabel.slice(0, 1) || "؟"}</span>
          <span className="min-w-0 truncate text-[12.5px] text-ink-soft" dir="ltr">
            {userLabel}
          </span>
        </div>
        <SignOutButton />
      </div>
    </aside>
  );
}
