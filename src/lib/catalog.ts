import type { Database } from "@/lib/database.types";

export type Category = Database["public"]["Enums"]["product_category"];

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "electrical", label: "أجهزة كهربائية" },
  { value: "electronic", label: "أجهزة إلكترونية" },
  { value: "accessory", label: "إكسسوارات" },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

/** Accessories are cash-only. */
export const allowsInstallments = (c: Category) => c !== "accessory";

export const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
export const optional = (v: FormDataEntryValue | null) => str(v) || null;
