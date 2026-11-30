"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { str } from "@/lib/catalog";
import { FREQUENCIES, parseMonths } from "@/lib/plans";
import type { FormState } from "@/components/ui";
import type { Frequency } from "@/lib/installments";

export async function createPlan(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd.get("name"));
  const frequency = str(fd.get("frequency")) as Frequency;
  const months = parseMonths(str(fd.get("months")));
  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "اكتب اسم الخطة.";
  if (!FREQUENCIES.some((f) => f.value === frequency)) fieldErrors.frequency = "اختر نوع الدفع.";
  if (!months) fieldErrors.months = "اكتب المدد بالأشهر، مثل: 4، 5، 6";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const { data, error } = await supabase.from("installment_plans").insert({ name, frequency }).select("id").single();
  if (error) return { error: error.code === "23505" ? "أكو خطة بنفس الاسم." : "تعذر حفظ الخطة." };
  const terms = await supabase.from("plan_terms").insert(months!.map((m) => ({ plan_id: data.id, months: m })));
  if (terms.error) return { error: "انحفظت الخطة بس المدد ما انحفظت. أضفها من جديد." };
  revalidatePath("/plans");
  return { ok: `انضافت خطة «${name}».` };
}

export async function addTerms(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const planId = str(fd.get("plan_id"));
  const months = parseMonths(str(fd.get("months")));
  if (!months) return { fieldErrors: { months: "أرقام أشهر بين 1 و 60." } };
  const { error } = await supabase.from("plan_terms").upsert(
    months.map((m) => ({ plan_id: planId, months: m, active: true })),
    { onConflict: "plan_id,months" },
  );
  if (error) return { error: "تعذر إضافة المدد." };
  revalidatePath("/plans");
  return { ok: "انضافت." };
}

export async function toggleTerm(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("plan_terms").update({ active: fd.get("active") === "true" }).eq("id", str(fd.get("id")));
  revalidatePath("/plans");
}

export async function togglePlan(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("installment_plans").update({ active: fd.get("active") === "true" }).eq("id", str(fd.get("id")));
  revalidatePath("/plans");
}
