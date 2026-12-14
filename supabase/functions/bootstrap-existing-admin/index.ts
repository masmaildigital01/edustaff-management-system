import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const jsonHeaders = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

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

function headersFor(req: Request): Headers {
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
      // APP_BASE_URL validation is handled by the request path.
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

  const appBase = Deno.env.get("APP_BASE_URL");
  try {
    const appUrl = new URL(appBase ?? "");
    if (appUrl.protocol !== "https:" || appUrl.username || appUrl.password) {
      return reply(req, 503, { error: "service_not_configured" });
    }
    const origin = req.headers.get("Origin");
    if (origin && origin !== appUrl.origin) return reply(req, 403, { error: "forbidden" });
  } catch {
    return reply(req, 503, { error: "service_not_configured" });
  }

  const expected = Deno.env.get("EDUSTAFF_BOOTSTRAP_KEY") ?? "";
  const supplied = req.headers.get("x-bootstrap-key") ?? "";
  if (expected.length < 32 || !supplied || !safeEqual(supplied, expected)) {
    return reply(req, 401, { error: "unauthorized" });
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 4096) return reply(req, 413, { error: "payload_too_large" });

  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply(req, 413, { error: "payload_too_large" });
    const input = JSON.parse(raw);

    const institutionName = String(input.institution_name ?? "").trim();
    const institutionSlug = String(input.institution_slug ?? "").trim().toLowerCase();
    const authUserId = String(input.auth_user_id ?? "").trim();
    const fullName = String(input.full_name ?? "").trim();
    const email = String(input.email ?? "").trim().toLowerCase();
    const username = String(input.username ?? "").trim().toLowerCase();

    if (
      !institutionName || institutionName.length < 2 || institutionName.length > 160 ||
      !/^[a-z0-9][a-z0-9-]{1,62}$/.test(institutionSlug) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(authUserId) ||
      !fullName || fullName.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)
    ) {
      return reply(req, 400, { error: "invalid_payload" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      console.error("Existing-user bootstrap environment is incomplete");
      return reply(req, 503, { error: "service_unavailable" });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Confirm this project contains exactly one non-deleted Auth account.
    const { data: users, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 2,
    });
    if (listError) {
      console.error("Unable to inspect Auth users");
      return reply(req, 503, { error: "service_unavailable" });
    }
    if (users.users.length !== 1 || users.users[0].id !== authUserId) {
      return reply(req, 409, { error: "auth_user_state_mismatch" });
    }

    const { data: authResult, error: authError } = await admin.auth.admin.getUserById(authUserId);
    const authUser = authResult?.user;
    if (
      authError || !authUser || !authUser.email ||
      authUser.email.toLowerCase() !== email ||
      !authUser.email_confirmed_at
    ) {
      return reply(req, 409, { error: "auth_user_not_verified" });
    }

    const { data: profileId, error: bootstrapError } = await admin.rpc(
      "bootstrap_existing_admin_data",
      {
        p_institution_name: institutionName,
        p_institution_slug: institutionSlug,
        p_auth_user_id: authUserId,
        p_email: email,
        p_full_name: fullName,
        p_username: username,
      },
    );

    if (bootstrapError || !profileId) {
      console.error("Existing-user profile provisioning failed");
      return reply(req, 409, { error: "bootstrap_not_completed" });
    }

    return reply(req, 200, { status: "existing_user_attached" });
  } catch {
    console.error("Existing-user bootstrap request was invalid");
    return reply(req, 400, { error: "invalid_request" });
  }
});
