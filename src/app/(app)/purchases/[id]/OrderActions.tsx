"use client";

import { useActionState } from "react";
import { PackageCheck, X } from "lucide-react";
import { cancelPurchaseOrder, receivePurchaseOrder } from "../actions";
import { FormMessage, type FormState } from "@/components/ui";

export function OrderActions({ id, payment }: { id: string; payment: "cash" | "credit" }) {
  const [recv, receive, receiving] = useActionState<FormState, FormData>(receivePurchaseOrder, {});
  const [canc, cancel, cancelling] = useActionState<FormState, FormData>(cancelPurchaseOrder, {});
  const busy = receiving || cancelling;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <form action={receive} onSubmit={(e) => !confirm(payment === "cash" ? "استلام البضاعة وتسجيل الدفع النقدي للمورد؟" : "استلام البضاعة وتسجيلها دين بذمتنا للمورد؟") && e.preventDefault()}>
          <input type="hidden" name="id" value={id} />
          <button className="btn-primary" disabled={busy}>
            <PackageCheck size={18} aria-hidden /> {receiving ? "جارِ الاستلام…" : "استلام للمخزن"}
          </button>
        </form>
        <form action={cancel} onSubmit={(e) => !confirm("إلغاء أمر الشراء؟ ما يمكن التراجع.") && e.preventDefault()}>
          <input type="hidden" name="id" value={id} />
          <button className="btn-quiet hover:!bg-overdue-soft hover:text-overdue" disabled={busy}>
            <X size={18} aria-hidden /> {cancelling ? "جارِ الإلغاء…" : "إلغاء الأمر"}
          </button>
        </form>
      </div>
      <FormMessage state={recv.error || recv.ok ? recv : canc} />
    </div>
  );
}
