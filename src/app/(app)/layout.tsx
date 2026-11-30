import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/shell/Sidebar";
import { MobileBottomNav, MobileTopBar } from "@/components/shell/MobileNav";
import { TopBar } from "@/components/shell/TopBar";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { email, supabase } = await requireUser();
  const { count } = await supabase.from("collection_list").select("sale_id", { count: "exact", head: true }).gt("overdue_amount", 0);

  return (
    <>
      <Sidebar userLabel={email ?? ""} />
      <MobileTopBar />
      <div className="lg:ms-64">
        <TopBar userLabel={email ?? ""} overdue={count ?? 0} />
        <main className="min-h-dvh px-4 pt-5 pb-28 lg:px-10 lg:pt-1 lg:pb-12">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
      <MobileBottomNav />
    </>
  );
}
