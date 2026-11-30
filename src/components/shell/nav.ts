import {
  Banknote,
  BarChart3,
  Boxes,
  CalendarClock,
  HandCoins,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
  Users,
  Wallet,
  Landmark,
  CircleDollarSign,
  ClipboardList,
  BadgeDollarSign,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; ready: boolean };
export type NavGroup = { label: string; items: NavItem[] };

// `ready: false` items render as "قريباً" and are not links, so nothing pretends to work before it is built.
export const NAV: NavGroup[] = [
  {
    label: "اليومي",
    items: [
      { href: "/", label: "الرئيسية", icon: LayoutDashboard, ready: true },
      { href: "/pos", label: "نقطة البيع", icon: ShoppingCart, ready: true },
      { href: "/collections", label: "الاستحصال", icon: HandCoins, ready: true },
      { href: "/sales", label: "المبيعات", icon: ReceiptText, ready: true },
    ],
  },
  {
    label: "العملاء",
    items: [
      { href: "/customers", label: "العملاء", icon: Users, ready: true },
      { href: "/reps", label: "المندوبين", icon: UserRound, ready: true },
    ],
  },
  {
    label: "المخزن",
    items: [
      { href: "/products", label: "المنتجات", icon: Package, ready: true },
      { href: "/inventory", label: "المخزون", icon: Boxes, ready: true },
      { href: "/purchases", label: "أوامر الشراء", icon: ClipboardList, ready: true },
      { href: "/suppliers", label: "الموردين", icon: Truck, ready: true },
      { href: "/plans", label: "خطط الأقساط", icon: CalendarClock, ready: true },
    ],
  },
  {
    label: "المالية",
    items: [
      { href: "/cash", label: "الصناديق", icon: Wallet, ready: true },
      { href: "/income", label: "الإيرادات", icon: CircleDollarSign, ready: true },
      { href: "/expenses", label: "المصروفات", icon: Banknote, ready: true },
      { href: "/partners", label: "الشركاء", icon: Landmark, ready: true },
    ],
  },
  {
    label: "الموظفين",
    items: [
      { href: "/employees", label: "الموظفين", icon: UserRound, ready: true },
      { href: "/payroll", label: "الرواتب", icon: BadgeDollarSign, ready: true },
    ],
  },
  {
    label: "النظام",
    items: [
      { href: "/reports", label: "التقارير", icon: BarChart3, ready: true },
      { href: "/settings", label: "الإعدادات", icon: Settings, ready: true },
    ],
  },
];

/** The four daily actions on the phone's bottom bar; everything else lives behind "المزيد". */
export const MOBILE_PRIMARY = ["/", "/pos", "/collections", "/customers"];

export const ALL_ITEMS = NAV.flatMap((g) => g.items);

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
