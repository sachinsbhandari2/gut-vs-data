import "server-only";

// The only code that talks to the database. It only reads. The key stays on the server.
function connection() {
  const url = process.env.SUPABASE_URL?.trim(), key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are not set");
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
  return { base: `${url.replace(/\/+$/, "")}/rest/v1`, headers };
}

export async function read<T>(table: string, params: Record<string, string>): Promise<T[]> {
  const { base, headers } = connection();
  const r = await fetch(`${base}/${table}?${new URLSearchParams(params)}`, { headers, cache: "no-store" });
  if (!r.ok) throw new Error(`Reading ${table} failed (${r.status})`);
  return r.json();
}
