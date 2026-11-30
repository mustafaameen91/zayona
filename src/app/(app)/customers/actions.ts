"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import type { FormState } from "@/components/ui";
import { readUpload } from "@/lib/uploads";

const MAX_DOC = 8 * 1024 * 1024;

export async function saveCustomer(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id")) || null;
  const name = str(fd.get("name"));
  const docs = fd.getAll("documents").filter((f): f is File => f instanceof File && f.size > 0);

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "اكتب اسم العميل.";
  const uploads = await Promise.all(docs.map((f) => readUpload(f, ["jpg", "png", "webp", "heic", "pdf"], MAX_DOC)));
  const bad = uploads.find((u) => "error" in u);
  if (bad && "error" in bad) fieldErrors.documents = bad.error!;
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const row = {
    name,
    phone: optional(fd.get("phone")),
    phone2: optional(fd.get("phone2")),
    address: optional(fd.get("address")),
    rep_id: optional(fd.get("rep_id")),
    notes: optional(fd.get("notes")),
    disabled: fd.get("disabled") === "on",
    notifications_muted: fd.get("notifications_muted") === "on",
  };
  const { data, error } = id
    ? await supabase.from("customers").update(row).eq("id", id).select("id").single()
    : await supabase.from("customers").insert(row).select("id").single();
  if (error) return { error: "تعذر حفظ العميل. حاول مرة ثانية." };

  for (const [i, u] of uploads.entries()) {
    if ("error" in u) continue;
    const path = `${data.id}/${u.name}`;
    const up = await supabase.storage.from("customer-docs").upload(path, u.bytes, { contentType: u.contentType });
    if (up.error) return { error: "انحفظ العميل بس أحد المستمسكات ما انرفع. افتح العميل وارفعه مرة ثانية." };
    await supabase.from("customer_documents").insert({ customer_id: data.id, path, label: docs[i].name.slice(0, 120) });
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${data.id}`);
  redirect(`/customers/${data.id}`);
}

export async function saveRep(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd.get("name"));
  if (!name) return { fieldErrors: { name: "اكتب اسم المندوب." } };
  const { error } = await supabase.from("employees").insert({ name, phone: optional(fd.get("phone")), job_title: "مندوب", is_rep: true });
  if (error) return { error: "تعذر إضافة المندوب." };
  revalidatePath("/reps");
  return { ok: `انضاف ${name}.` };
}
