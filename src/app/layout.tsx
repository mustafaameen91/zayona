import type { Metadata, Viewport } from "next";
import { Readex_Pro } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

const readex = Readex_Pro({
  variable: "--font-readex",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: { default: "بورصة زيونة", template: "%s · بورصة زيونة" },
  description: "نظام إدارة المبيعات والأقساط",
  applicationName: "بورصة زيونة",
  icons: {
    icon: [{ url: "/icons/icon-32.png", sizes: "32x32" }, { url: "/brand/mark.svg", type: "image/svg+xml" }],
    apple: "/icons/icon-180.png",
  },
  appleWebApp: { capable: true, title: "زيونة", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b5a45",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${readex.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
