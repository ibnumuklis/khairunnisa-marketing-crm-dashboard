"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getModule, getPanel, moduleRoles } from "@/lib/modules";

function parseValue(value: FormDataEntryValue | null, type: string) {
  if (typeof value !== "string" || value.trim() === "") return null;
  if (type === "number") {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) throw new Error("Nilai angka tidak valid.");
    return parsed;
  }
  if (type === "date" || type === "datetime-local") return type === "datetime-local" ? new Date(value).toISOString() : value;
  return value.trim();
}

async function getActor() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) throw new Error("Sesi login tidak valid. Silakan masuk kembali.");
  const { data: roleData, error: roleError } = await supabase.from("user_roles").select("role,is_active").eq("user_id", userId).maybeSingle();
  if (roleError || !roleData?.is_active) throw new Error("Akun belum memiliki peran aktif.");
  return { supabase, userId, role: roleData.role as string };
}

function assertStagingWriteAccess() {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const expectedProjectRef = process.env.STAGING_SUPABASE_PROJECT_REF;
  const actualProjectRef = configuredUrl ? new URL(configuredUrl).hostname.split(".")[0] : "";
  const isExplicitStaging = process.env.APP_DATA_ENV === "staging";
  const isProductionDeployment = process.env.VERCEL_ENV === "production";
  const isCurrentSharedProject = actualProjectRef === "dbfiannawsefzxpvxpik";

  if (!isExplicitStaging || !expectedProjectRef || actualProjectRef !== expectedProjectRef || isProductionDeployment || isCurrentSharedProject) {
    throw new Error("Mode aman aktif: perubahan data dinonaktifkan. Penulisan hanya boleh diaktifkan pada proyek Supabase staging terpisah yang project ref-nya telah diverifikasi.");
  }
}

export async function saveModuleRecord(formData: FormData) {
  assertStagingWriteAccess();
  const slug = String(formData.get("module") ?? "");
  const table = String(formData.get("table") ?? "");
  const recordId = String(formData.get("record_id") ?? "");
  const moduleConfig = getModule(slug);
  const panel = getPanel(table);
  if (!moduleConfig || !panel || !moduleConfig.panels.some((item) => item.table === table)) throw new Error("Modul atau tabel tidak dikenali.");
  const allowedRoles = moduleRoles[table] ?? [];
  const { supabase, userId, role } = await getActor();
  if (!allowedRoles.includes(role)) throw new Error("Peran Anda tidak memiliki izin untuk mengubah data ini.");

  const payload: Record<string, unknown> = {};
  for (const field of panel.fields) {
    if (field.hidden) continue;
    const value = parseValue(formData.get(field.name), field.type);
    if (field.required && (value === null || value === "")) throw new Error(`Kolom "${field.label}" wajib diisi.`);
    if (field.type === "number" && value !== null) {
      if (field.min !== undefined && Number(value) < field.min) throw new Error(`Kolom "${field.label}" di bawah batas minimum.`);
      if (field.max !== undefined && Number(value) > field.max) throw new Error(`Kolom "${field.label}" melebihi batas maksimum.`);
    }
    if (value !== null) payload[field.name] = value;
  }

  if (["activities","leads","customers","action_plans","customer_interactions"].includes(table)) {
    if (role === "team") payload.owner_user_id = userId;
    else if (!recordId && !payload.owner_user_id) payload.owner_user_id = userId;
    if (!recordId) payload.created_by = userId;
  }
  if (table === "kpi_actuals") {
    const target = Number(payload.target_value ?? 0);
    const actual = Number(payload.actual_value ?? 0);
    if (payload.target_value !== undefined && payload.actual_value !== undefined && target >= 0 && actual >= 0) {
      const { data: kpiDefinition, error: kpiError } = await supabase.from("kpi_definitions").select("direction").eq("id", String(payload.kpi_id ?? "")).maybeSingle();
      if (kpiError || !kpiDefinition) throw new Error("Definisi KPI tidak ditemukan.");
      const rate = kpiDefinition.direction === "lower_is_better"
        ? (actual === 0 ? 100 : (target / actual) * 100)
        : (target === 0 ? null : (actual / target) * 100);
      payload.achievement_rate = rate === null ? null : Math.round(rate * 100) / 100;
    }
    if (!recordId) payload.entered_by = userId;
  }
  if (table === "customer_interactions") {
    if (!recordId && !payload.owner_user_id) payload.owner_user_id = userId;
    if (!recordId) payload.created_by = userId;
    const direction = String(payload.direction ?? "");
    const channel = String(payload.channel ?? "");
    if (direction === "outbound" && ["whatsapp","email","instagram","facebook"].includes(channel)) {
      let consent: { consent_status: string; communication_opt_out: boolean } | null = null;
      if (payload.customer_id) {
        const { data, error } = await supabase.from("customers").select("consent_status,communication_opt_out").eq("id", String(payload.customer_id)).maybeSingle();
        if (error) throw new Error("Status persetujuan pelanggan tidak dapat diverifikasi.");
        consent = data;
      } else if (payload.lead_id) {
        const { data, error } = await supabase.from("leads").select("consent_status,communication_opt_out").eq("id", String(payload.lead_id)).maybeSingle();
        if (error) throw new Error("Status persetujuan prospek tidak dapat diverifikasi.");
        consent = data;
      }
      if (!consent || consent.consent_status !== "opted_in" || consent.communication_opt_out) {
        throw new Error("Interaksi pemasaran keluar diblokir. Pastikan persetujuan pelanggan tercatat sebagai opted_in dan tidak ada permintaan berhenti.");
      }
      payload.consent_checked = true;
    }
  }
  if (table === "transactions") {
    if (!recordId) { payload.revenue_eligible = false; payload.financial_reconciliation_status = "unreconciled"; }
    const grossValue = payload.gross_amount;
    const discountValue = payload.discount_amount;
    if (grossValue === undefined || grossValue === null) {
      payload.gross_amount = null;
      payload.discount_amount = discountValue ?? null;
      payload.net_amount = null;
    } else {
      const gross = Number(grossValue);
      const discount = Number(discountValue ?? 0);
      const net = Number(payload.net_amount ?? (gross - discount));
      if (net < 0 || discount > gross) throw new Error("Nilai transaksi tidak valid: diskon tidak boleh melebihi nilai bruto.");
      payload.discount_amount = discount;
      payload.net_amount = net;
    }
  }
  if (table === "content_metrics" && !recordId) payload.source = "manual";
  if (["programs","activities","customers","campaigns","promotions","marketing_cost_records","customer_interactions"].includes(table)) payload.updated_at = new Date().toISOString();
  if (["promotions","marketing_cost_records","customer_interactions"].includes(table) && !recordId) payload.created_by = userId;

  if (recordId) {
    const { error } = await supabase.from(table).update(payload).eq("id", recordId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from(table).insert(payload);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/");
  revalidatePath(`/modules/${slug}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}
