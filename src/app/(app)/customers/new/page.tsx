import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { CustomerForm } from "../CustomerForm";

export const metadata: Metadata = { title: "عميل جديد" };

export default async function NewCustomerPage() {
  const { supabase } = await requireUser();
  const { data: reps } = await supabase.from("employees").select("id, name").eq("is_rep", true).eq("active", true).order("name");
  return (
    <>
      <PageHeader title="عميل جديد" />
      <CustomerForm reps={reps ?? []} />
    </>
  );
}
