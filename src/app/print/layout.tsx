import { requireUser } from "@/lib/auth";

export default async function PrintLayout({ children }: LayoutProps<"/print">) {
  await requireUser();
  return <main className="min-h-dvh bg-ground print:bg-white">{children}</main>;
}
