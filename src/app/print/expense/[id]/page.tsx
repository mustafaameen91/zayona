import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "سند صرف" };

export default async function ExpenseVoucher(props: PageProps<"/print/expense/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const { data: e } = await supabase.from("expenses").select("*, expense_types(name)").eq("id", id).maybeSingle();
  if (!e) notFound();
  return (
    <PrintShell title="سند صرف" number={e.number} date={formatDate(e.spent_on)} size="A5" signatures={["الصارف", "المستلم"]}>
      <p className="mb-4 text-[15px]">
        صُرف مبلغ <strong className="text-[17px]">{formatMoney(e.amount, e.currency as Currency)}</strong> عن <strong>{e.expense_types?.name}</strong>
      </p>
      <Facts
        rows={[
          ["منو صرف", e.paid_by ?? "—"],
          ["منو استلم", e.received_by ?? "—"],
          ...(e.currency === "USD" ? ([["سعر الصرف", `${Number(e.fx_rate).toLocaleString("en-US")} (${formatMoney(e.amount_iqd)})`]] as [string, string][]) : []),
          ["ملاحظات", e.notes ?? "—"],
        ]}
      />
    </PrintShell>
  );
}
