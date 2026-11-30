import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { todayBaghdad } from "@/lib/dates";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui";
import { Pos } from "./Pos";

export const metadata: Metadata = { title: "نقطة البيع" };

// shortcut: all active customers and in-stock products load into the page; switch to server search past ~2,000 rows.
export default async function PosPage() {
  const { supabase } = await requireUser();
  const [{ data: products }, { data: stock }, { data: units }, { data: markups }, { data: plans }, { data: customers }, { data: reps }, settings] = await Promise.all([
    supabase.from("products").select("id, name, brand, model, category, cash_price").eq("active", true).order("name"),
    supabase.from("product_stock").select("product_id, qty"),
    supabase.from("stock_units").select("id, product_id, serial").eq("sold", false),
    supabase.from("product_markups").select("product_id, term_id, markup_type, markup_value"),
    supabase.from("installment_plans").select("id, name, frequency, plan_terms(id, months, active)").eq("active", true).order("name"),
    supabase.from("customers").select("id, name, phone, rep_id").eq("disabled", false).order("name"),
    supabase.from("employees").select("id, name").eq("is_rep", true).eq("active", true).order("name"),
    getSettings(supabase),
  ]);
  const qty = new Map((stock ?? []).map((s) => [s.product_id, s.qty ?? 0]));
  const inStock = (products ?? []).map((p) => ({ ...p, cash_price: Number(p.cash_price), qty: qty.get(p.id) ?? 0 })).filter((p) => p.qty > 0);
  const terms = (plans ?? []).flatMap((p) =>
    p.plan_terms.filter((t) => t.active).sort((a, b) => a.months - b.months).map((t) => ({ id: t.id, months: t.months, plan: p.name, frequency: p.frequency })),
  );

  return (
    <>
      <PageHeader title="نقطة البيع" />
      {!inStock.length ? (
        <EmptyState title="ماكو بضاعة بالمخزن" body="استلم أمر شراء حتى تدخل البضاعة وتقدر تبيعها." action={{ href: "/purchases/new", label: "أمر شراء جديد" }} />
      ) : (
        <Pos
          products={inStock}
          units={units ?? []}
          markups={(markups ?? []).map((m) => ({ ...m, markup_value: Number(m.markup_value) }))}
          terms={terms}
          customers={customers ?? []}
          reps={reps ?? []}
          roundingUnit={settings.rounding_unit}
          defaultRate={Number(settings.default_usd_rate)}
          today={todayBaghdad()}
        />
      )}
    </>
  );
}
