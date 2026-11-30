"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "طباعة" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-quiet print:hidden">
      <Printer size={16} aria-hidden /> {label}
    </button>
  );
}
