import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OWNER_EMAIL = "aradprogramming@gmail.com";
const ALLOWED_ROLES = new Set(["admin", "editor", "analyst", "product_manager", "campaign_manager", "viewer"]);
const DEFAULT_ORIGINS = ["https://aradprogramming.github.io"];
const ALLOWED_ORIGINS = (Deno.env.get("ADLAND_ALLOWED_ORIGINS") ?? DEFAULT_ORIGINS.join(","))
  .split(",").map((value) => value.trim()).filter(Boolean);
const AUTH_REDIRECT_URL = Deno.env.get("ADLAND_AUTH_REDIRECT_URL")
  ?? "https://aradprogramming.github.io/AdLandSite/brand-engine/";

function response(request: Request, status: number, body: unknown) {
  const origin = request.headers.get("origin") ?? "";
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  });
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, apikey, x-client-info, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function validEmail(value: unknown): value is string {
  return typeof value === "string"
    && value.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function findAuthUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((item) => item.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 1000) break;
  }
  return null;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return response(request, 204, {});
  if (request.method !== "POST") return response(request, 405, { error: "Method not allowed." });

  const origin = request.headers.get("origin") ?? "";
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return response(request, 403, { error: "Origin is not allowed." });
  }
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return response(request, 503, { error: "Server-side Supabase secrets are not configured." });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return response(request, 401, { error: "A signed-in user session is required." });

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const caller = userData.user;
  if (userError || !caller?.email || !caller.email_confirmed_at) {
    return response(request, 401, { error: "A verified email account is required." });
  }
  if (caller.email.toLowerCase() !== OWNER_EMAIL) {
    return response(request, 403, { error: "Only the AdLand owner can manage access." });
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return response(request, 400, { error: "Invalid JSON request body." });
  }

  const action = body.action;
  if (!["invite", "set_role", "set_permissions", "deactivate", "activate", "remove"].includes(String(action))) {
    return response(request, 400, { error: "Unsupported action." });
  }

  try {
    if (action === "invite") {
      if (!validEmail(body.email)) return response(request, 400, { error: "Enter a valid email address." });
      const email = body.email.trim().toLowerCase();
      const role = String(body.role ?? "");
      if (email === OWNER_EMAIL) return response(request, 400, { error: "The owner account cannot be changed through member management." });
      if (!ALLOWED_ROLES.has(role)) return response(request, 400, { error: "Unsupported member role." });

      let target = await findAuthUserByEmail(admin, email);
      let invitationSent = false;
      if (!target) {
        const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: AUTH_REDIRECT_URL });
        if (error) throw error;
        target = data.user;
        invitationSent = true;
      }
      if (!target?.id) return response(request, 502, { error: "The identity provider did not return a user record." });

      const { error: memberError } = await admin.from("brand_members").upsert({
        user_id: target.id,
        email,
        role,
        is_active: true,
        invited_by: caller.id,
      }, { onConflict: "user_id" });
      if (memberError) throw memberError;

      return response(request, 200, { ok: true, invitation_sent: invitationSent, email, role });
    }

    const userId = typeof body.user_id === "string" ? body.user_id : "";
    if (!userId || userId === caller.id) {
      return response(request, 400, { error: "A different member account must be selected." });
    }

    const { data: member, error: memberLookupError } = await admin
      .from("brand_members").select("user_id,email,role,is_active").eq("user_id", userId).maybeSingle();
    if (memberLookupError) throw memberLookupError;
    if (!member) return response(request, 404, { error: "The member record was not found." });
    if (member.email.toLowerCase() === OWNER_EMAIL) {
      return response(request, 403, { error: "The owner account is protected." });
    }

    if (action === "set_role") {
      const role = String(body.role ?? "");
      if (!ALLOWED_ROLES.has(role)) return response(request, 400, { error: "Unsupported member role." });
      const { error } = await admin.from("brand_members").update({ role }).eq("user_id", userId);
      if (error) throw error;
    } else if (action === "set_permissions") {
      const allowedModules = new Set(["content","social","campaigns","analytics","products","assets","reports"]);
      if (!Array.isArray(body.permissions) || body.permissions.length > 7) {
        return response(request, 400, { error: "A permission list of at most seven modules is required." });
      }
      const rows = [];
      const seen = new Set<string>();
      for (const raw of body.permissions) {
        if (!raw || typeof raw !== "object") return response(request, 400, { error: "Invalid permission entry." });
        const item = raw as Record<string, unknown>;
        const module = String(item.module ?? "");
        if (!allowedModules.has(module) || seen.has(module)) return response(request, 400, { error: "Unsupported or duplicate permission module." });
        seen.add(module);
        const can_manage = item.can_manage === true;
        const can_approve = item.can_approve === true;
        const can_publish = item.can_publish === true;
        const can_view = item.can_view === true || can_manage || can_approve || can_publish;
        rows.push({ user_id: userId, module, can_view, can_manage, can_approve, can_publish, updated_by: caller.id });
      }
      if (rows.length !== 7) return response(request, 400, { error: "Send all seven module permission records so no existing module is accidentally omitted." });
      const { error: upsertError } = await admin.from("brand_member_permissions").upsert(rows, { onConflict: "user_id,module" });
      if (upsertError) throw upsertError;
    } else if (action === "deactivate" || action === "activate") {
      const { error } = await admin.from("brand_members")
        .update({ is_active: action === "activate" }).eq("user_id", userId);
      if (error) throw error;
    } else if (action === "remove") {
      const { error } = await admin.from("brand_members").delete().eq("user_id", userId);
      if (error) throw error;
    }

    return response(request, 200, { ok: true, action, user_id: userId });
  } catch (error) {
    console.error("[manage-brand-member]", error);
    return response(request, 500, { error: error instanceof Error ? error.message : "Member management failed." });
  }
});
