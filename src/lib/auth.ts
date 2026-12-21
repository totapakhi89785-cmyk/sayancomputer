import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function requireAdmin() {
  const headerStore = await headers();
  const authorization = headerStore.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    console.error("[requireAdmin] Missing or invalid Authorization header");
    return null;
  }

  const accessToken = authorization.slice("Bearer ".length).trim();
  if (!accessToken) {
    console.error("[requireAdmin] Empty bearer token");
    return null;
  }

  const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
  if (authError || !userData.user) {
    console.error("[requireAdmin] Supabase rejected access token:", authError?.message ?? "No user returned");
    return null;
  }

  const { data: adminRow, error: adminError } = await supabaseAdmin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (adminError) {
    console.error("[requireAdmin] admin_users query failed:", adminError.message);
    return null;
  }

  if (!adminRow) {
    console.error("[requireAdmin] Authenticated user has no admin_users row:", userData.user.id);
    return null;
  }

  return userData.user;
}
