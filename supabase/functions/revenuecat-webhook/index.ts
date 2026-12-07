import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// RevenueCat calls this whenever someone buys, renews, cancels or lapses.
// It copies the result into public.profiles.plan, which the `scan` function reads to set the AI scan limit.
// Deploy with JWT verification OFF (RevenueCat has no Supabase login). The shared secret below protects it.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GRANT = new Set(["INITIAL_PURCHASE", "RENEWAL", "PRODUCT_CHANGE", "UNCANCELLATION", "NON_RENEWING_PURCHASE"]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const secret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
  if (!secret) return json({ error: "not_configured" }, 503);
  if (req.headers.get("Authorization") !== `Bearer ${secret}`) return json({ error: "unauthorized" }, 401);

  let event: Record<string, unknown>;
  try {
    event = ((await req.json()) as { event?: Record<string, unknown> }).event ?? {};
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const type = String(event.type ?? "");
  const updates = new Map<string, "free" | "premium">();
  const ids = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

  if (GRANT.has(type)) {
    updates.set(String(event.app_user_id ?? ""), "premium");
  } else if (type === "EXPIRATION") {
    updates.set(String(event.app_user_id ?? ""), "free");
  } else if (type === "CANCELLATION" && event.cancel_reason === "CUSTOMER_SUPPORT") {
    // A refund: access ends now. A normal cancel keeps Premium until the period ends (then EXPIRATION arrives).
    updates.set(String(event.app_user_id ?? ""), "free");
  } else if (type === "TRANSFER") {
    // The subscription moved to a new install (after Restore purchase on a new phone or reinstall).
    for (const id of ids(event.transferred_from)) updates.set(id, "free");
    for (const id of ids(event.transferred_to)) updates.set(id, "premium");
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  for (const [userId, plan] of updates) {
    if (!UUID.test(userId)) continue; // RevenueCat anonymous ids are not our users
    const { error } = await admin.from("profiles").upsert({ user_id: userId, plan }, { onConflict: "user_id" });
    if (error && error.code !== "23503") return json({ error: "server" }, 500); // 23503: user no longer exists, nothing to do
  }
  return json({ ok: true });
});
