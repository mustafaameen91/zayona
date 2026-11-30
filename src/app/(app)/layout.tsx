import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/shell/Sidebar";
import { MobileBottomNav, MobileTopBar } from "@/components/shell/MobileNav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { email } = await requireUser();

  return (
    <>
      <Sidebar userLabel={email ?? ""} />
      <MobileTopBar />
      <main className="lg:ms-64 min-h-dvh px-4 pt-5 pb-28 lg:px-10 lg:pt-9 lg:pb-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <MobileBottomNav />
    </>
  );
}
