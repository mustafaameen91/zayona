"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { repMonth } from "@/lib/reps";
import type { FormState } from "@/components/ui";

export async function createRun(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const period = str(fd.get("period"));
  if (!/^\d{4}-\d{2}$/.test(period)) return { error: "اختر الشهر." };
  const { data, error } = await supabase.rpc("create_payroll_run", { p_period: period });
  if (error) return { error: error.code === "23505" ? "مسير هذا الشهر موجود." : "تعذر إنشاء المسير." };
  revalidatePath("/payroll");
  redirect(`/payroll/${data}`);
}

const num = (fd: FormData, k: string) => (str(fd.get(k)) ? parseAmount(fd.get(k)) : 0);

export async function saveItem(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id"));
  const fields = ["bonus", "other_additions", "absent_days", "penalty", "other_deductions", "advance_deduction"] as const;
  const values = Object.fromEntries(fields.map((f) => [f, num(fd, f)])) as Record<(typeof fields)[number], number | null>;
  const bad = fields.find((f) => values[f] === null);
  if (bad) return { error: "أرقام فقط بالحقول." };
  if (values.absent_days! > 31) return { error: "أيام الغياب أكثر من 31." };

  const incType = fd.get("incentive_type") === "percent" ? "percent" : fd.get("incentive_type") === "fixed" ? "fixed" : null;
  const incValue = incType ? num(fd, "incentive_value") : null;
  if (incType && incValue === null) return { error: "قيمة الحافز أرقام فقط." };

  let incentiveAmount = incType === "fixed" ? incValue! : 0;
  if (incType === "percent") {
    // percent of the employee's own sales in the run's month (reps only)
    const { data: item } = await supabase.from("payroll_items").select("employee_id, currency, payroll_runs(period)").eq("id", id).single();
    if (!item?.payroll_runs) return { error: "السطر غير موجود." };
    if (item.currency !== "IQD") return { error: "حافز النسبة للرواتب بالدينار بس. للراتب بالدولار استخدم مبلغ ثابت." };
    const sales = (await repMonth(supabase, item.payroll_runs.period)).get(item.employee_id)?.value ?? 0;
    incentiveAmount = Math.round((sales * incValue!) / 100);
  }

  const { error } = await supabase
    .from("payroll_items")
    .update({ ...(values as Record<string, number>), incentive_type: incType, incentive_value: incValue, incentive_amount: incentiveAmount, notes: optional(fd.get("notes")) })
    .eq("id", id);
  if (error) return { error: error.code === "P0001" ? error.message : "تعذر الحفظ." };
  revalidatePath("/payroll");
  return { ok: "انحفظ." };
}

async function runAction(fn: "approve_payroll_run" | "reopen_payroll_run", fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id"));
  const { error } = await supabase.rpc(fn, { p_run: id });
  if (error) return { error: error.message, at: Date.now() };
  revalidatePath(`/payroll/${id}`);
  revalidatePath("/payroll");
  return { ok: fn === "approve_payroll_run" ? "انعتمد المسير." : "رجع مسودة.", at: Date.now() };
}
export async function approveRun(_p: FormState, fd: FormData) {
  return runAction("approve_payroll_run", fd);
}
export async function reopenRun(_p: FormState, fd: FormData) {
  return runAction("reopen_payroll_run", fd);
}
export async function payRun(_p: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id"));
  const { error } = await supabase.rpc("pay_payroll_run", { p_run: id, p_date: str(fd.get("pay_date")) || (null as never) });
  if (error) return { error: error.message, at: Date.now() };
  revalidatePath(`/payroll/${id}`);
  revalidatePath("/payroll");
  revalidatePath("/cash");
  return { ok: "انصرفت الرواتب وطلعت من الصندوق.", at: Date.now() };
}
