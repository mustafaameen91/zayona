import type { ReactNode } from "react";

/** Every page opens with this: the title, an optional one-line context, and the page's actions. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-6">
      <div className="min-w-0">
        <h1 className="text-[24px] lg:text-[30px] font-normal leading-tight tracking-[-0.01em] text-ink text-balance">{title}</h1>
        {description && <p className="mt-1.5 text-[14.5px] text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
