import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Every page and action calls this: the proxy only redirects, it does not authorize. */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  // A valid session is not enough: only accounts in app_admins may use the system.
  const { data: admin } = await supabase.rpc("is_admin");
  if (!admin) redirect("/login?denied=1"); // the proxy signs the session out; this guards actions too
  return { supabase, userId: data.claims.sub, email: data.claims.email as string | undefined };
}
