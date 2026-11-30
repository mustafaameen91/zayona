"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ALL_ITEMS, MOBILE_PRIMARY, isActive } from "./nav";
import { NavGroups, SignOutButton } from "./Sidebar";
import { Mark } from "./Mark";

export function MobileTopBar() {
  return (
    <header className="lg:hidden sticky top-0 z-20 flex items-center gap-2.5 h-14 px-4 bg-panel/90 backdrop-blur border-b border-line pt-[env(safe-area-inset-top)] box-content">
      <Mark size={32} />
      <span className="text-[16px] font-semibold text-ink">بورصة زيونة</span>
    </header>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const primary = MOBILE_PRIMARY.map((href) => ALL_ITEMS.find((i) => i.href === href)!);
  const close = () => sheet.current?.close();

  return (
    <>
      <nav
        aria-label="التنقل السريع"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 bg-panel/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]"
      >
        {primary.map((item) => {
          const Icon = item.icon;
          const active = item.ready && isActive(pathname, item.href);
          const cls = `flex flex-col items-center justify-center gap-1 h-16 text-[11.5px] ${
            active ? "text-velvet-900 font-semibold" : item.ready ? "text-ink-soft" : "text-ink-faint/60"
          }`;
          const content = (
            <>
              <span className={`grid place-items-center h-7 w-12 rounded-full ${active ? "bg-velvet-100" : ""}`}>
                <Icon size={20} strokeWidth={active ? 2.1 : 1.75} aria-hidden className={active ? "text-velvet-900" : undefined} />
              </span>
              {item.label}
            </>
          );
          return item.ready ? (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cls}>
              {content}
            </Link>
          ) : (
            <span key={item.href} className={cls} aria-disabled="true" title="قريباً">
              {content}
            </span>
          );
        })}
        <button type="button" onClick={() => sheet.current?.showModal()} className="flex flex-col items-center justify-center gap-1 h-16 text-[11.5px] text-ink-soft">
          <span className="grid place-items-center h-7 w-12">
            <Menu size={20} strokeWidth={1.75} aria-hidden />
          </span>
          المزيد
        </button>
      </nav>

      <dialog
        ref={sheet}
        aria-label="كل الأقسام"
        onClick={(e) => e.target === sheet.current && close()}
        className="m-0 ms-auto h-dvh max-h-none w-[min(20rem,88vw)] bg-panel text-ink p-0 backdrop:bg-ink/40"
      >
        <div className="flex items-center justify-between h-14 px-4 pt-[env(safe-area-inset-top)] box-content">
          <span className="text-[16px] font-semibold">كل الأقسام</span>
          <button type="button" onClick={close} aria-label="إغلاق" className="grid place-items-center h-11 w-11 -me-2 rounded-full hover:bg-ground">
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="px-3 pb-6">
          <NavGroups onNavigate={close} />
          <div className="mt-5 border-t border-line pt-3">
            <SignOutButton />
          </div>
        </div>
      </dialog>
    </>
  );
}
