import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell, printTable } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";

export const metadata = { title: "كشف حساب مورد" };

export default async function SupplierStatement(props: PageProps<"/print/supplier/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: s }, { data: ledger }] = await Promise.all([
    supabase.from("suppliers").select("*").eq("id", id).maybeSingle(),
    supabase.from("supplier_ledger").select("*").eq("supplier_id", id).order("entry_date").order("kind", { ascending: false }),
  ]);
  if (!s) notFound();
  const rows = (ledger ?? []).reduce<{ l: NonNullable<typeof ledger>[number]; run: number }[]>((acc, l) => {
    acc.push({ l, run: (acc.at(-1)?.run ?? 0) + Number(l.debit_iqd) - Number(l.credit_iqd) });
    return acc;
  }, []);
  return (
    <PrintShell title="كشف حساب مورد" date={formatDate(todayBaghdad())} signatures={["المحاسب", "المورد"]}>
      <div className="mb-5">
        <Facts
          rows={[
            ["المورد", s.name],
            ["الهاتف", <span key="p" dir="ltr">{s.phone ?? "—"}</span>],
            ["الرصيد بذمتنا", formatMoney(rows.at(-1)?.run ?? 0)],
            ["العنوان", s.address ?? "—"],
          ]}
        />
      </div>
      <table className={printTable}>
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>البيان</th>
            <th>المبلغ الأصلي</th>
            <th>عليه</th>
            <th>له</th>
            <th>الرصيد</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ l, run }) => (
            <tr key={`${l.kind}-${l.ref_id}`}>
              <td>{formatDate(l.entry_date)}</td>
              <td>{l.kind === "purchase" ? `أمر شراء #${l.ref_number}` : "تسديد"}</td>
              <td>{formatMoney(l.amount, l.currency as Currency)}</td>
              <td>{Number(l.debit_iqd) ? formatMoney(l.debit_iqd) : ""}</td>
              <td>{Number(l.credit_iqd) ? formatMoney(l.credit_iqd) : ""}</td>
              <td>{formatMoney(run)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </PrintShell>
  );
}
