import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage(props: PageProps<"/login">) {
  const denied = (await props.searchParams).denied === "1";
  return (
    <main className="min-h-dvh grid lg:grid-cols-[1fr_minmax(26rem,34rem)]">
      <section className="hidden lg:flex flex-col justify-between bg-velvet-900 text-white p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark.svg" alt="" width={56} height={56} className="rounded-[14px]" />
        <div className="max-w-md">
          <p className="text-[34px] font-semibold leading-snug text-balance">بورصة زيونة</p>
          <p className="mt-3 text-[16px] leading-relaxed text-velvet-200">
            المبيعات والأقساط والاستحصال والصناديق، بمكان واحد.
          </p>
        </div>
        <p className="text-[13px] text-velvet-200/70">الأجهزة الكهربائية · الأجهزة الإلكترونية · الإكسسوارات</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 bg-ground">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.svg" alt="" width={44} height={44} className="rounded-[11px]" />
            <span className="text-[20px] font-semibold">بورصة زيونة</span>
          </div>
          <h1 className="text-[24px] font-semibold text-ink">تسجيل الدخول</h1>
          <p className="mt-1.5 mb-7 text-[14.5px] text-ink-soft">الدخول للشريكين فقط.</p>
          {denied && (
            <p role="alert" className="mb-5 rounded-[var(--radius-control)] bg-overdue-soft px-3.5 py-2.5 text-[14px] text-overdue">
              هذا الحساب ما عنده صلاحية على النظام.
            </p>
          )}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
