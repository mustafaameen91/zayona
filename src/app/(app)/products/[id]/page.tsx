import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { ProductForm } from "../ProductForm";
import { MarkupsForm } from "./MarkupsForm";
import { allowsInstallments } from "@/lib/catalog";

export const metadata: Metadata = { title: "تعديل منتج" };

export default async function EditProductPage(props: PageProps<"/products/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const { data: product } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (!product) notFound();

  const imageUrl = product.image_path
    ? (await supabase.storage.from("products").createSignedUrl(product.image_path, 3600)).data?.signedUrl
    : null;

  const [{ data: plans }, { data: markups }] = await Promise.all([
    supabase.from("installment_plans").select("name, frequency, plan_terms(id, months, active)").eq("active", true).order("name"),
    supabase.from("product_markups").select("term_id, markup_type, markup_value").eq("product_id", id),
  ]);
  const terms = (plans ?? []).flatMap((p) =>
    p.plan_terms.filter((t) => t.active).sort((a, b) => a.months - b.months).map((t) => ({ id: t.id, months: t.months, plan: p.name, frequency: p.frequency })),
  );

  return (
    <>
      <PageHeader title={product.name} description="تعديل بيانات المنتج" />
      <ProductForm product={product} imageUrl={imageUrl} />
      {allowsInstallments(product.category) && (
        <MarkupsForm productId={id} cashPrice={Number(product.cash_price)} terms={terms} markups={(markups ?? []).map((m) => ({ ...m, markup_value: Number(m.markup_value) }))} />
      )}
    </>
  );
}
