import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { CustomerForm } from "../../CustomerForm";

export const metadata: Metadata = { title: "تعديل عميل" };

export default async function EditCustomerPage(props: PageProps<"/customers/[id]/edit">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: customer }, { data: reps }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase.from("employees").select("id, name").eq("is_rep", true).eq("active", true).order("name"),
  ]);
  if (!customer) notFound();
  return (
    <>
      <PageHeader title={`تعديل ${customer.name}`} />
      <CustomerForm customer={customer} reps={reps ?? []} />
    </>
  );
}
