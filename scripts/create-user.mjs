// Usage: node --env-file=.env.local scripts/create-user.mjs <email> <password> "<display name>"
// Creates a partner account and adds it to app_admins. Public sign-up is disabled, so this is the only way in.
import { createClient } from "@supabase/supabase-js";

const [email, password, name] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Usage: create-user.mjs <email> <password (8+ chars)> "<name>"');
  process.exit(1);
}

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

const { data, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { name: name ?? email },
});
if (error) {
  console.error(error.message);
  process.exit(1);
}
// Only listed accounts are admins (RLS checks app_admins); an account outside the list sees nothing.
const grant = await admin.from("app_admins").insert({ user_id: data.user.id });
if (grant.error) {
  console.error(`Created ${data.user.email} but could not grant admin: ${grant.error.message}`);
  process.exit(1);
}
console.log(`Created admin ${data.user.email} (${data.user.id})`);
