import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { todayBaghdad } from "@/lib/dates";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui";
import { PurchaseForm } from "./PurchaseForm";

export const metadata: Metadata = { title: "أمر شراء جديد" };

export default async function NewPurchasePage() {
  const { supabase } = await requireUser();
  const [{ data: suppliers }, { data: products }, settings] = await Promise.all([
    supabase.from("suppliers").select("id, name").eq("active", true).order("name"),
    supabase.from("products").select("id, name").eq("active", true).order("name"),
    getSettings(supabase),
  ]);

  return (
    <>
      <PageHeader title="أمر شراء جديد" description="ينحفظ كمسودة. البضاعة تدخل المخزن لما تضغط «استلام»." />
      {!suppliers?.length || !products?.length ? (
        <EmptyState
          title={!suppliers?.length ? "أضف مورد أول" : "أضف منتج أول"}
          body="أمر الشراء يحتاج مورد واحد ومنتج واحد على الأقل."
          action={!suppliers?.length ? { href: "/suppliers/new", label: "إضافة مورد" } : { href: "/products/new", label: "إضافة منتج" }}
        />
      ) : (
        <PurchaseForm suppliers={suppliers} products={products} defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />
      )}
    </>
  );
}
