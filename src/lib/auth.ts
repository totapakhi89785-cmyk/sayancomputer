import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function requireAdmin() {
  // The admin dashboard sends the Supabase access token in the Authorization header.
  // Read that token here instead of relying on a cookie that may not be present on API requests.
  const headerStore = await headers();
  const authorization = headerStore.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const accessToken = authorization.slice("Bearer ".length).trim();
  if (!accessToken) {
    return null;
  }

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
  if (authError || !user) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return user;
}
