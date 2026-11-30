import Link from "next/link";
import { Bell } from "lucide-react";
import { formatDate, todayBaghdad } from "@/lib/dates";

/** Desktop top row: today's date, overdue bell (real count), the signed-in account. */
export function TopBar({ userLabel, overdue }: { userLabel: string; overdue: number }) {
  const weekday = new Intl.DateTimeFormat("ar-IQ", { weekday: "long", timeZone: "Asia/Baghdad" }).format(new Date());
  return (
    <div className="hidden lg:flex items-center justify-between h-[72px] px-10">
      <p className="text-[13.5px] text-ink-faint">
        {weekday} · {formatDate(todayBaghdad())}
      </p>
      <div className="flex items-center gap-3">
        <Link
          href="/collections?tab=overdue"
          aria-label={overdue ? `${overdue} عميل متأخر` : "ماكو متأخرين"}
          className="relative grid h-10 w-10 place-items-center rounded-full bg-panel text-ink-soft shadow-[var(--shadow-card)] hover:text-ink"
        >
          <Bell size={18} strokeWidth={1.8} aria-hidden />
          {overdue > 0 && <span className="absolute -top-0.5 -end-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-overdue px-1 text-[11px] font-semibold text-white ring-2 ring-ground">{overdue}</span>}
        </Link>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-velvet-900 text-[14px] font-semibold uppercase text-white" title={userLabel}>
          {userLabel.slice(0, 1) || "؟"}
        </span>
      </div>
    </div>
  );
}
