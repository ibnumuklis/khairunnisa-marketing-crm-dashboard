import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.1";

const branchAllowlist = new Set(["AN", "CH", "FC", "GW", "PG", "PK"]);
const isAllowedOrigin = (origin: string) =>
  origin === "http://localhost:3000" ||
  (origin.startsWith("https://khairunnisa-marketing-crm-dashboard") && origin.endsWith(".vercel.app"));

function response(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin"
    }
  });
}

function normalizeBranches(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => String(item).trim().toUpperCase()).filter((item) => branchAllowlist.has(item)))];
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (!isAllowedOrigin(origin)) return new Response("Origin not allowed", { status: 403 });

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin"
      }
    });
  }
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, origin);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return response({ error: "Authentication required" }, 401, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return response({ error: "Server authentication is not configured" }, 500, origin);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return response({ error: "Invalid session" }, 401, origin);

  const actorId = authData.user.id;
  const { data: actorRole, error: actorRoleError } = await adminClient
    .from("user_roles")
    .select("role,is_active")
    .eq("user_id", actorId)
    .maybeSingle();

  if (actorRoleError || actorRole?.role !== "management" || !actorRole.is_active) {
    return response({ error: "Management access required" }, 403, origin);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return response({ error: "Invalid JSON body" }, 400, origin);
  }

  const action = String(body.action ?? "");
  const actualProjectRef = (() => {
    try {
      return new URL(supabaseUrl).hostname.split(".")[0];
    } catch {
      return "";
    }
  })();
  const stagingMutationsEnabled =
    Deno.env.get("APP_DATA_ENV") === "staging" &&
    Deno.env.get("ALLOW_STAGING_ADMIN_MUTATIONS") === "true" &&
    Boolean(Deno.env.get("STAGING_SUPABASE_PROJECT_REF")) &&
    Deno.env.get("STAGING_SUPABASE_PROJECT_REF") === actualProjectRef &&
    actualProjectRef !== "dbfiannawsefzxpvxpik";

  if (action !== "list" && !stagingMutationsEnabled) {
    return response({
      error: "Mode aman aktif: perubahan akun dinonaktifkan. Mutasi hanya boleh dilakukan pada proyek Supabase staging terpisah yang project ref-nya telah diverifikasi."
    }, 403, origin);
  }

  if (action === "list") {
    const { data: authUsers, error: usersError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (usersError) return response({ error: usersError.message }, 500, origin);
    const { data: roles, error: rolesError } = await adminClient
      .from("user_roles")
      .select("user_id,role,is_active,display_name,branch_codes,created_at");
    if (rolesError) return response({ error: rolesError.message }, 500, origin);

    const roleMap = new Map((roles ?? []).map((role) => [role.user_id, role]));
    const users = (authUsers.users ?? []).map((user) => {
      const role = roleMap.get(user.id);
      return {
        user_id: user.id,
        email: user.email ?? "",
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at ?? null,
        role: role?.role ?? null,
        display_name: role?.display_name ?? user.user_metadata?.display_name ?? "",
        is_active: role?.is_active ?? false,
        branch_codes: role?.branch_codes ?? []
      };
    });
    return response({ users }, 200, origin);
  }

  if (action === "invite") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const displayName = String(body.display_name ?? "").trim();
    const role = String(body.role ?? "");
    const branchCodes = normalizeBranches(body.branch_codes);

    if (!validEmail(email)) return response({ error: "Email tidak valid." }, 400, origin);
    if (displayName.length < 2 || displayName.length > 80) return response({ error: "Nama tampilan harus 2–80 karakter." }, 400, origin);
    if (!["team", "spv"].includes(role)) return response({ error: "Role undangan hanya Team atau SPV." }, 400, origin);
    if (branchCodes.length === 0) return response({ error: "Pilih minimal satu cabang untuk akun Team/SPV." }, 400, origin);

    const { data: existingUsers, error: existingError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (existingError) return response({ error: existingError.message }, 500, origin);
    if ((existingUsers.users ?? []).some((user) => (user.email ?? "").toLowerCase() === email)) {
      return response({ error: "Akun dengan email tersebut sudah terdaftar. Gunakan tindakan kelola akun." }, 409, origin);
    }

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { display_name: displayName },
      redirectTo: `${origin}/accept-invite`
    });
    if (inviteError || !inviteData.user) return response({ error: inviteError?.message ?? "Undangan gagal dibuat." }, 400, origin);

    const { error: roleError } = await adminClient.from("user_roles").upsert({
      user_id: inviteData.user.id,
      role,
      is_active: true,
      display_name: displayName,
      branch_codes: branchCodes
    }, { onConflict: "user_id" });

    if (roleError) return response({ error: `Undangan terkirim, tetapi role belum tersimpan: ${roleError.message}`, invited_user_id: inviteData.user.id }, 500, origin);

    await adminClient.from("audit_logs").insert({
      actor_user_id: actorId,
      action: "USER_INVITED",
      table_name: "user_roles",
      record_id: inviteData.user.id,
      new_data: { role, is_active: true, branch_codes: branchCodes }
    });

    return response({ success: true, user: { user_id: inviteData.user.id, email, display_name: displayName, role, is_active: true, branch_codes: branchCodes } }, 200, origin);
  }

  if (action === "update") {
    const targetId = String(body.user_id ?? "");
    const displayName = String(body.display_name ?? "").trim();
    const role = String(body.role ?? "");
    const branchCodes = normalizeBranches(body.branch_codes);
    const isActive = body.is_active !== false;

    if (!targetId || targetId === actorId) return response({ error: "Akun utama tidak dapat diubah role/status-nya dari halaman ini." }, 400, origin);
    if (displayName.length < 2 || displayName.length > 80) return response({ error: "Nama tampilan harus 2–80 karakter." }, 400, origin);
    if (!["team", "spv"].includes(role)) return response({ error: "Role hanya Team atau SPV." }, 400, origin);
    if (branchCodes.length === 0) return response({ error: "Pilih minimal satu cabang." }, 400, origin);

    const { data: targetRole } = await adminClient.from("user_roles").select("role").eq("user_id", targetId).maybeSingle();
    if (targetRole?.role === "management") return response({ error: "Role Management utama tidak dapat diubah melalui halaman ini." }, 403, origin);

    const { error: updateError } = await adminClient.from("user_roles").upsert({
      user_id: targetId,
      role,
      is_active: isActive,
      display_name: displayName,
      branch_codes: branchCodes
    }, { onConflict: "user_id" });
    if (updateError) return response({ error: updateError.message }, 400, origin);

    await adminClient.from("audit_logs").insert({
      actor_user_id: actorId,
      action: "USER_ROLE_UPDATED",
      table_name: "user_roles",
      record_id: targetId,
      new_data: { role, is_active: isActive, branch_codes: branchCodes }
    });

    return response({ success: true }, 200, origin);
  }

  if (action === "deactivate") {
    const targetId = String(body.user_id ?? "");
    if (!targetId || targetId === actorId) return response({ error: "Akun utama tidak dapat dinonaktifkan dari halaman ini." }, 400, origin);
    const { data: targetRole } = await adminClient.from("user_roles").select("role").eq("user_id", targetId).maybeSingle();
    if (!targetRole) return response({ error: "Role akun tidak ditemukan." }, 404, origin);
    if (targetRole.role === "management") return response({ error: "Akun Management utama tidak dapat dinonaktifkan dari halaman ini." }, 403, origin);

    const { error: deactivateError } = await adminClient.from("user_roles").update({ is_active: false }).eq("user_id", targetId);
    if (deactivateError) return response({ error: deactivateError.message }, 400, origin);

    await adminClient.from("audit_logs").insert({
      actor_user_id: actorId,
      action: "USER_DEACTIVATED",
      table_name: "user_roles",
      record_id: targetId,
      new_data: { is_active: false }
    });
    return response({ success: true }, 200, origin);
  }

  return response({ error: "Unsupported action" }, 400, origin);
});
