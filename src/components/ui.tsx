"use client";

import Link from "next/link";
import { createContext, startTransition, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: string; at?: number };

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[var(--radius-panel)] border border-line bg-panel ${className}`}>{children}</section>;
}

export function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="block mb-1.5 text-[14px] font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-[13px] text-overdue">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

/** Props that wire an input to its Field's error message. */
export const errProps = (name: string, state: FormState) =>
  state.fieldErrors?.[name] ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};

const PendingContext = createContext(false);

/**
 * A form that keeps what the user typed when the server returns an error.
 * (A plain `<form action>` resets every field after the action, even on failure.)
 * Fields are cleared only after a successful action that returns `ok`.
 */
export function ActionForm({
  action,
  state,
  pending,
  className,
  children,
}: {
  action: (fd: FormData) => void;
  state: FormState;
  pending: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form
      ref={ref}
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <PendingContext value={pending}>{children}</PendingContext>
    </form>
  );
}

export function SubmitButton({ children, pendingText = "جارِ الحفظ…", className = "btn-primary" }: { children: ReactNode; pendingText?: string; className?: string }) {
  const ctxPending = useContext(PendingContext);
  const { pending: statusPending } = useFormStatus();
  const pending = ctxPending || statusPending;
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-[var(--radius-control)] bg-overdue-soft px-3.5 py-2.5 text-[14px] text-overdue">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="rounded-[var(--radius-control)] bg-paid-soft px-3.5 py-2.5 text-[14px] text-paid">
        {state.ok}
      </p>
    );
  return null;
}

type Tone = "neutral" | "paid" | "due" | "overdue" | "gold";
const tones: Record<Tone, string> = {
  neutral: "bg-velvet-100 text-velvet-900",
  paid: "bg-paid-soft text-paid",
  due: "bg-due-soft text-due",
  overdue: "bg-overdue-soft text-overdue",
  gold: "bg-gold-100 text-gold-600",
};
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[12.5px] font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <Panel className="px-6 py-12 text-center">
      <p className="text-[16px] font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[14.5px] leading-relaxed text-ink-soft">{body}</p>
      {action && (
        <Link href={action.href} className="btn-primary mt-5">
          {action.label}
        </Link>
      )}
    </Panel>
  );
}

/** Table shell: scrolls sideways on phones instead of squashing columns. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <Panel className="relative overflow-x-auto">
      <table className="w-full min-w-[640px] text-[14.5px] [&_th]:h-11 [&_th]:px-4 [&_th]:text-start [&_th]:font-medium [&_th]:text-ink-soft [&_th]:bg-ground/60 [&_th]:border-b [&_th]:border-line [&_td]:px-4 [&_td]:py-3 [&_tbody_tr]:border-b [&_tbody_tr]:border-line [&_tbody_tr:last-child]:border-0 [&_tbody_tr:hover]:bg-ground/50">
        {children}
      </table>
    </Panel>
  );
}
