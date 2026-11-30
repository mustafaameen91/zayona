import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { SupplierForm } from "../../SupplierForm";

export const metadata: Metadata = { title: "تعديل مورد" };

export default async function EditSupplierPage(props: PageProps<"/suppliers/[id]/edit">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const { data: supplier } = await supabase.from("suppliers").select("*").eq("id", id).maybeSingle();
  if (!supplier) notFound();
  return (
    <>
      <PageHeader title={`تعديل ${supplier.name}`} />
      <SupplierForm supplier={supplier} />
    </>
  );
}
