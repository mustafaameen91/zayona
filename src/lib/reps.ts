import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/** Devices sold and sales value per rep in a month (YYYY-MM). Disabled customers are excluded. */
export async function repMonth(supabase: SupabaseClient<Database>, month: string) {
  const [y, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("sales")
    .select("rep_id, total_iqd, customers(disabled), sale_items(qty, products(category))")
    .neq("status", "cancelled")
    .not("rep_id", "is", null)
    .gte("sale_date", `${month}-01`)
    .lt("sale_date", end);
  const out = new Map<string, { devices: number; value: number; sales: number }>();
  for (const s of data ?? []) {
    if (s.customers?.disabled) continue;
    const r = out.get(s.rep_id!) ?? { devices: 0, value: 0, sales: 0 };
    r.devices += s.sale_items.filter((i) => i.products?.category !== "accessory").reduce((a, i) => a + i.qty, 0);
    r.value += Number(s.total_iqd);
    r.sales += 1;
    out.set(s.rep_id!, r);
  }
  return out;
}
