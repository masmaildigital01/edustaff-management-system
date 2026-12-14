import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const jsonHeaders = { "Content-Type": "application/json", "Cache-Control": "no-store" };

function safeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const size = Math.max(left.length, right.length);
  for (let i = 0; i < size; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

function getCors(req: Request): Headers {
  const headers = new Headers(jsonHeaders);
  headers.set("Vary", "Origin");
  const base = Deno.env.get("APP_BASE_URL");
  const origin = req.headers.get("Origin");
  if (base && origin) {
    try {
      if (new URL(base).origin === origin) {
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Allow-Headers", "content-type, x-bootstrap-key");
        headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      }
    } catch {
      // Invalid APP_BASE_URL is handled by the main request path.
    }
  }
  return headers;
}

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: getCors(req) });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const headers = getCors(req);
    if (req.headers.get("Origin") && !headers.has("Access-Control-Allow-Origin")) {
      return new Response("forbidden", { status: 403 });
    }
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") return reply(req, 405, { error: "method_not_allowed" });

  const origin = req.headers.get("Origin");
  const appBase = Deno.env.get("APP_BASE_URL");
  if (!appBase) return reply(req, 503, { error: "service_not_configured" });
  try {
    const appUrl = new URL(appBase);
    if (appUrl.protocol !== "https:" || appUrl.username || appUrl.password) {
      return reply(req, 503, { error: "service_not_configured" });
    }
    if (origin && origin !== appUrl.origin) return reply(req, 403, { error: "forbidden" });
  } catch {
    return reply(req, 503, { error: "service_not_configured" });
  }

  const expected = Deno.env.get("EDUSTAFF_BOOTSTRAP_KEY");
  const supplied = req.headers.get("x-bootstrap-key") ?? "";
  if (!expected || !supplied || !safeEqual(supplied, expected)) {
    return reply(req, 401, { error: "unauthorized" });
  }

  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > 4096) return reply(req, 413, { error: "payload_too_large" });

  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply(req, 413, { error: "payload_too_large" });
    const input = JSON.parse(raw);
    const institutionName = String(input.institution_name ?? "").trim();
    const institutionSlug = String(input.institution_slug ?? "").trim().toLowerCase();
    const fullName = String(input.full_name ?? "").trim();
    const email = String(input.email ?? "").trim().toLowerCase();
    const username = String(input.username ?? "").trim().toLowerCase();

    if (
      !institutionName || institutionName.length < 2 || institutionName.length > 160 ||
      !/^[a-z0-9][a-z0-9-]{1,62}$/.test(institutionSlug) ||
      !fullName || fullName.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)
    ) {
      return reply(req, 400, { error: "invalid_payload" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      console.error("Bootstrap environment is incomplete");
      return reply(req, 503, { error: "service_unavailable" });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: users, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });
    if (listError) {
      console.error("Unable to inspect Auth state", listError.message);
      return reply(req, 503, { error: "service_unavailable" });
    }
    if (users.users.length > 0) {
      return reply(req, 409, { error: "bootstrap_already_locked" });
    }

    const callbackUrl = `${appBase.replace(/\/$/, "")}/auth/callback`;
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
      email,
      { redirectTo: callbackUrl },
    );

    if (inviteError || !invited?.user) {
      if (invited?.user?.id) {
        const cleanup = await admin.auth.admin.deleteUser(invited.user.id);
        if (cleanup.error) console.error("Auth invite cleanup failed", cleanup.error.message);
      }
      console.error("Auth invitation failed", inviteError?.message ?? "missing_user");
      return reply(req, 502, { error: "invitation_failed" });
    }

    const { error: bootstrapError } = await admin.rpc("bootstrap_admin_data", {
      p_institution_name: institutionName,
      p_institution_slug: institutionSlug,
      p_auth_user_id: invited.user.id,
      p_email: email,
      p_full_name: fullName,
      p_username: username,
    });

    if (bootstrapError) {
      const cleanup = await admin.auth.admin.deleteUser(invited.user.id);
      if (cleanup.error) {
        console.error("CRITICAL: bootstrap rollback could not delete Auth user", cleanup.error.message);
      }
      console.error("Bootstrap data transaction failed", bootstrapError.message);
      return reply(req, 409, { error: "bootstrap_not_completed" });
    }

    return reply(req, 200, { status: "invitation_sent" });
  } catch (error) {
    console.error("Bootstrap request failed", error instanceof Error ? error.message : "unknown");
    return reply(req, 400, { error: "invalid_request" });
  }
});
