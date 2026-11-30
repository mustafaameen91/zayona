import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/PageHeader";
import { SupplierForm } from "../SupplierForm";

export const metadata: Metadata = { title: "مورد جديد" };

export default function NewSupplierPage() {
  return (
    <>
      <PageHeader title="مورد جديد" />
      <SupplierForm />
    </>
  );
}
