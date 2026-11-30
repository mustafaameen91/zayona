import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Panel } from "@/components/ui";
import { FREQUENCIES, frequencyLabel } from "@/lib/plans";
import { AddTermsForm, NewPlanForm } from "./PlanForms";
import { count } from "@/lib/dates";
import { togglePlan, toggleTerm } from "./actions";

export const metadata: Metadata = { title: "خطط الأقساط" };

export default async function PlansPage() {
  const { supabase } = await requireUser();
  const { data: plans } = await supabase.from("installment_plans").select("*, plan_terms(*)").order("active", { ascending: false }).order("name");
  const unit = (f: string) => FREQUENCIES.find((x) => x.value === f)?.unit;

  return (
    <>
      <PageHeader title="خطط الأقساط" description="الخطة تحدد نوع الدفع ومدده. سعر الأقساط يتحدد على كل منتج، مو على الخطة." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="flex flex-col gap-4">
          {!plans?.length ? (
            <EmptyState title="ماكو خطط لحد هسه" body="سوّ خطة (يومي أو أسبوعي أو شهري) وحدد مددها بالأشهر. بعدها حدد نسبة التحميل لكل منتج." />
          ) : (
            plans.map((p) => (
              <Panel key={p.id} className={`p-5 ${p.active ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[17px] font-semibold">{p.name}</h2>
                    <Badge tone="gold">{frequencyLabel(p.frequency)}</Badge>
                    {!p.active && <Badge>موقوفة</Badge>}
                  </div>
                  <form action={togglePlan}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="active" value={String(!p.active)} />
                    <button className="text-[13.5px] text-ink-soft hover:text-ink underline underline-offset-4">{p.active ? "إيقاف الخطة" : "تفعيل الخطة"}</button>
                  </form>
                </div>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {[...p.plan_terms]
                    .sort((a, b) => a.months - b.months)
                    .map((t) => (
                      <li key={t.id}>
                        <form action={toggleTerm}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="active" value={String(!t.active)} />
                          <button
                            title={t.active ? "اضغط للإيقاف" : "اضغط للتفعيل"}
                            className={`h-9 px-3.5 rounded-full border text-[14px] transition-colors ${t.active ? "border-velvet-200 bg-velvet-100 text-velvet-900 hover:bg-velvet-200" : "border-line text-ink-faint line-through hover:bg-ground"}`}
                          >
                            {count(t.months, "شهر", "أشهر")}
                          </button>
                        </form>
                      </li>
                    ))}
                </ul>
                <p className="mt-2 text-[12.5px] text-ink-faint">
                  القسط كل {unit(p.frequency)}. اضغط على المدة حتى توقفها أو تفعّلها.
                </p>
                <div className="mt-3">
                  <AddTermsForm planId={p.id} />
                </div>
              </Panel>
            ))
          )}
        </div>
        <NewPlanForm />
      </div>
    </>
  );
}
