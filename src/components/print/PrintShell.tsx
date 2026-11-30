import type { ReactNode } from "react";
import { PrintToolbar } from "./PrintToolbar";

/** A printed document with the company header, a title block and signature lines. */
export function PrintShell({
  title,
  number,
  numberLabel = "رقم",
  date,
  size = "A4",
  signatures = ["المستلم", "المحاسب"],
  children,
}: {
  title: string;
  number?: string | number | null;
  numberLabel?: string;
  date?: string;
  size?: "A4" | "A5";
  signatures?: string[];
  children: ReactNode;
}) {
  return (
    <>
      <style>{`@page { size: ${size}; margin: 12mm; }`}</style>
      <PrintToolbar />
      <article className={`mx-auto bg-white text-ink print:shadow-none shadow-[0_2px_24px_rgba(16,32,26,0.08)] ${size === "A5" ? "max-w-[148mm]" : "max-w-[210mm]"} p-[12mm] print:p-0 my-6 print:my-0`}>
        <header className="flex items-start justify-between gap-6 border-b-2 border-velvet-900 pb-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.svg" alt="" width={48} height={48} className="rounded-[11px]" />
            <div>
              <p className="text-[20px] font-semibold text-velvet-900 leading-tight">بورصة زيونة</p>
              <p className="text-[12px] text-ink-soft">الأجهزة الكهربائية · الأجهزة الإلكترونية · الإكسسوارات</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[18px] font-semibold">{title}</p>
            {number != null && <p className="text-[13px] text-ink-soft">{numberLabel} {number}</p>}
            {date && <p className="text-[13px] text-ink-soft">التاريخ {date}</p>}
          </div>
        </header>
        <div className="py-5 text-[13.5px]">{children}</div>
        {signatures.length > 0 && (
          <footer className="mt-8 grid gap-8 break-inside-avoid" style={{ gridTemplateColumns: `repeat(${signatures.length}, 1fr)` }}>
            {signatures.map((s) => (
              <div key={s} className="text-center">
                <div className="h-12 border-b border-ink-faint" />
                <p className="mt-1.5 text-[12.5px] text-ink-soft">{s}</p>
              </div>
            ))}
          </footer>
        )}
      </article>
    </>
  );
}

/** Label / value pairs in two columns. */
export function Facts({ rows, cols = 2 }: { rows: [string, ReactNode][]; cols?: 1 | 2 }) {
  return (
    <dl className={`grid gap-x-8 gap-y-2 ${cols === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-line pb-1.5">
          <dt className="text-ink-soft">{k}</dt>
          <dd className="font-medium text-end">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const printTable =
  "w-full border-collapse text-[12.5px] [&_th]:border [&_th]:border-line [&_th]:bg-ground [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-start [&_th]:font-medium [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1.5 [&_tr]:break-inside-avoid";
