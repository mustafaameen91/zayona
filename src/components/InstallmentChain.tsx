// The signature: a schedule drawn as a gold chain. One link per installment —
// filled when paid, half-filled when partly paid, hollow when due, red when overdue.

export type ChainLink = { seq: number; status: "paid" | "due" | "overdue"; paidRatio?: number; label?: string };

export function InstallmentChain({ links, caption }: { links: ChainLink[]; caption?: string }) {
  const paid = links.filter((l) => l.status === "paid").length;
  const overdue = links.filter((l) => l.status === "overdue").length;
  return (
    <figure className="m-0">
      <div className="flex flex-wrap gap-[3px]" role="img" aria-label={`${links.length} قسط: ${paid} مسدد، ${overdue} متأخر`}>
        {links.map((l) => {
          const ratio = l.status === "paid" ? 1 : (l.paidRatio ?? 0);
          return (
            <span
              key={l.seq}
              title={l.label}
              className={`relative h-3.5 w-5 overflow-hidden rounded-full border-[1.5px] ${
                l.status === "overdue" ? "border-overdue bg-overdue-soft" : l.status === "paid" ? "border-gold-500" : "border-gold-500/70 bg-panel"
              }`}
            >
              {ratio > 0 && <span className="absolute inset-y-0 start-0 bg-gold-500" style={{ width: `${Math.round(ratio * 100)}%` }} />}
            </span>
          );
        })}
      </div>
      {caption && <figcaption className="mt-2 text-[13px] text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}
