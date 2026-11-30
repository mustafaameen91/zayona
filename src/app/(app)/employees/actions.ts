"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import type { FormState } from "@/components/ui";

export async function saveEmployee(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id")) || null;
  const name = str(fd.get("name"));
  const salary = parseAmount(fd.get("base_salary") || "0");
  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "اكتب اسم الموظف.";
  if (salary === null) fieldErrors.base_salary = "الراتب أرقام فقط.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const row = {
    name,
    phone: optional(fd.get("phone")),
    job_title: optional(fd.get("job_title")),
    is_rep: fd.get("is_rep") === "on",
    base_salary: salary!,
    salary_currency: (fd.get("salary_currency") === "USD" ? "USD" : "IQD") as "IQD" | "USD",
    active: id ? fd.get("active") === "on" : true,
  };
  const { data, error } = id ? await supabase.from("employees").update(row).eq("id", id).select("id").single() : await supabase.from("employees").insert(row).select("id").single();
  if (error) return { error: "تعذر حفظ الموظف." };
  revalidatePath("/employees");
  revalidatePath("/reps");
  redirect(`/employees/${data.id}`);
}

export async function giveAdvance(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const employeeId = str(fd.get("employee_id"));
  const amount = parseAmount(fd.get("amount"));
  if (!amount) return { fieldErrors: { amount: "اكتب مبلغ السلفة." } };
  const { data: emp } = await supabase.from("employees").select("salary_currency").eq("id", employeeId).single();
  const { data: settings } = await supabase.from("settings").select("default_usd_rate").single();
  const currency = emp?.salary_currency ?? "IQD";
  const { error } = await supabase.from("advances").insert({
    employee_id: employeeId,
    amount,
    currency,
    fx_rate: currency === "USD" ? Number(settings?.default_usd_rate ?? 1500) : 1,
    given_on: str(fd.get("given_on")) || undefined,
    notes: optional(fd.get("notes")),
  });
  if (error) return { error: error.code === "P0001" ? error.message : "تعذر تسجيل السلفة." };
  revalidatePath(`/employees/${employeeId}`);
  revalidatePath("/cash");
  return { ok: "انسجلت السلفة وطلعت من الصندوق." };
}
