"use client";

import { Printer, X } from "lucide-react";

export function PrintToolbar() {
  return (
    <div className="print:hidden sticky top-0 z-10 flex justify-center gap-2 bg-ground/90 py-3 backdrop-blur">
      <button type="button" onClick={() => window.print()} className="btn-primary">
        <Printer size={18} aria-hidden /> طباعة
      </button>
      <button type="button" onClick={() => window.close()} className="btn-quiet">
        <X size={18} aria-hidden /> إغلاق
      </button>
    </div>
  );
}
