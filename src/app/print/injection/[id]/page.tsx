import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "سند قبض" };

export default async function InjectionVoucher(props: PageProps<"/print/injection/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const { data: i } = await supabase.from("partner_injections").select("*, partners(name)").eq("id", id).maybeSingle();
  if (!i) notFound();
  return (
    <PrintShell title="سند قبض (تعزيز صندوق)" number={i.number} date={formatDate(i.entry_date)} size="A5" signatures={["الشريك", "المستلم"]}>
      <p className="mb-4 text-[15px]">
        استلمنا من الشريك <strong>{i.partners?.name}</strong> مبلغاً قدره <strong className="text-[17px]">{formatMoney(i.amount, i.currency as Currency)}</strong> تعزيزاً للصندوق، ويبقى ديناً بذمة الشركة لحين تسديده.
      </p>
      <Facts
        rows={[
          ["الصندوق", i.currency === "USD" ? "الدولار" : "الدينار"],
          ...(i.currency === "USD" ? ([["سعر الصرف", `${Number(i.fx_rate).toLocaleString("en-US")} (${formatMoney(i.amount_iqd)})`]] as [string, string][]) : []),
          ["ملاحظات", i.notes ?? "—"],
        ]}
      />
    </PrintShell>
  );
}
