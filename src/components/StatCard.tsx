import Link from "next/link";
import type { LucideIcon } from "lucide-react";

const chips = {
  emerald: "bg-chip-emerald text-velvet-900",
  gold: "bg-chip-gold text-gold-600",
  blue: "bg-chip-blue text-[#2b56a8]",
  red: "bg-chip-red text-overdue",
} as const;

/** The Flowly-style figure: a tinted icon chip, a quiet label, a large value with a small unit. */
export function StatCard({
  icon: Icon,
  tone = "emerald",
  label,
  value,
  unit,
  note,
  href,
  danger,
}: {
  icon: LucideIcon;
  tone?: keyof typeof chips;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  href?: string;
  danger?: boolean;
}) {
  const body = (
    <>
      <span className={`grid h-10 w-10 sm:h-11 sm:w-11 shrink-0 place-items-center rounded-[14px] ${chips[tone]}`}>
        <Icon size={20} strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] text-ink-soft">{label}</p>
        <p className={`mt-0.5 text-[19px] sm:text-[22px] font-semibold leading-tight tracking-[-0.01em] ${danger ? "text-overdue" : "text-ink"}`}>
          {value}
          {unit && <span className="ms-1 text-[12px] font-medium text-ink-faint">{unit}</span>}
        </p>
        {note && <p className={`mt-0.5 truncate text-[12px] ${danger ? "text-overdue" : "text-ink-faint"}`}>{note}</p>}
      </div>
    </>
  );
  const cls = "card flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5";
  return href ? (
    <Link href={href} className={`${cls} transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,40,32,0.05),0_14px_32px_-14px_rgba(16,40,32,0.22)]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
