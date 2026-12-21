
async function api(url: string, body?: any) {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Admin session expired. Please login again.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${data.session.access_token}`,
  };

  if (!(body instanceof FormData) && body) {
    headers["Content-Type"] = "application/json";
  }

  const r = await fetch(url, {
    method: body ? "POST" : "GET",
    headers,
    body:
      body instanceof FormData
        ? body
        : body
          ? JSON.stringify(body)
          : undefined,
  });

  const d = await r.json();

  if (!r.ok) throw new Error(d.error || "Request failed");

  return d;
}
