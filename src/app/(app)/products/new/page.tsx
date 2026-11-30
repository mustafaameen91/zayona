import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/PageHeader";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "منتج جديد" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="منتج جديد" />
      <ProductForm />
    </>
  );
}
