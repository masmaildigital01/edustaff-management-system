import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const jsonHeaders = { "Content-Type": "application/json", "Cache-Control": "no-store" };

function headersFor(req: Request): Headers {
  const headers = new Headers(jsonHeaders);
  headers.set("Vary", "Origin");
  const base = Deno.env.get("APP_BASE_URL");
  const origin = req.headers.get("Origin");
  if (base && origin) {
    try {
      if (new URL(base).origin === origin) {
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Allow-Headers", "authorization, content-type, apikey, x-client-info");
        headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      }
    } catch {
      // Configuration validation occurs in the request handler.
    }
  }
  return headers;
}

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: headersFor(req) });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const headers = headersFor(req);
    if (req.headers.get("Origin") && !headers.has("Access-Control-Allow-Origin")) {
      return new Response("forbidden", { status: 403 });
    }
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") return reply(req, 405, { error: "method_not_allowed" });

  const base = Deno.env.get("APP_BASE_URL");
  try {
    if (!base || new URL(base).protocol !== "https:") {
      return reply(req, 503, { error: "service_not_configured" });
    }
    const origin = req.headers.get("Origin");
    if (origin && origin !== new URL(base).origin) return reply(req, 403, { error: "forbidden" });
  } catch {
    return reply(req, 503, { error: "service_not_configured" });
  }

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return reply(req, 401, { error: "not_authenticated" });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return reply(req, 503, { error: "service_unavailable" });

  try {
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authResult, error: authError } = await admin.auth.getUser(token);
    const user = authResult.user;
    if (authError || !user || !user.email || !user.email_confirmed_at) {
      return reply(req, 403, { error: "account_not_verified" });
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, institution_id, role, account_status, is_owner")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (profileError || !profile || profile.role !== "admin" || profile.is_owner) {
      return reply(req, 403, { error: "activation_not_allowed" });
    }

    const { count, error: countError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("institution_id", profile.institution_id);

    if (countError || count !== 1) {
      return reply(req, 403, { error: "activation_not_allowed" });
    }

    if (profile.account_status === "active") {
      return reply(req, 200, { status: "active" });
    }
    if (profile.account_status !== "invited") {
      return reply(req, 403, { error: "activation_not_allowed" });
    }

    const { data: updated, error: updateError } = await admin
      .from("profiles")
      .update({ account_status: "active", updated_at: new Date().toISOString() })
      .eq("id", profile.id)
      .eq("account_status", "invited")
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("Bootstrap profile activation failed", updateError.message);
      return reply(req, 500, { error: "activation_failed" });
    }

    if (!updated) {
      const { data: latest } = await admin
        .from("profiles")
        .select("account_status")
        .eq("id", profile.id)
        .maybeSingle();
      if (latest?.account_status === "active") return reply(req, 200, { status: "active" });
      return reply(req, 409, { error: "activation_conflict" });
    }

    return reply(req, 200, { status: "active" });
  } catch (error) {
    console.error("Activation request failed", error instanceof Error ? error.message : "unknown");
    return reply(req, 400, { error: "invalid_request" });
  }
});
