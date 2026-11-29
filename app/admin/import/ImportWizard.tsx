"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Row = Record<string, unknown>;
type DatasetName =
  | "campaigns"
  | "customers"
  | "memberships"
  | "leads"
  | "transactions"
  | "content_metrics"
  | "promotions"
  | "marketing_cost_records"
  | "baseline_metrics";

type ImportPack = {
  version: number;
  generated_at?: string;
  datasets: Partial<Record<DatasetName, Row[]>>;
  dataset_sources?: Partial<Record<DatasetName, string>>;
  dataset_periods?: Partial<Record<DatasetName, { start?: string | null; end?: string | null }>>;
  dataset_summaries?: Partial<Record<DatasetName, Record<string, unknown>>>;
  data_quality_notes?: { dataset?: DatasetName; severity?: "info" | "warning" | "error"; code?: string; message: string; row?: number; field?: string }[];
};

const order: DatasetName[] = [
  "campaigns",
  "customers",
  "memberships",
  "leads",
  "transactions",
  "content_metrics",
  "promotions",
  "marketing_cost_records",
  "baseline_metrics"
];

const sourceTypes: Record<DatasetName, string> = {
  campaigns: "campaigns",
  customers: "order_history",
  memberships: "membership",
  leads: "lead_history",
  transactions: "order_history",
  content_metrics: "content_metrics",
  promotions: "promotions",
  marketing_cost_records: "marketing_costs",
  baseline_metrics: "baseline_metrics"
};

const tableNames: Record<DatasetName, string> = {
  campaigns: "campaigns",
  customers: "customers",
  memberships: "memberships",
  leads: "leads",
  transactions: "transactions",
  content_metrics: "content_metrics",
  promotions: "promotions",
  marketing_cost_records: "marketing_cost_records",
  baseline_metrics: "baseline_metrics"
};

const conflictTargets: Record<DatasetName, string> = {
  campaigns: "campaign_code",
  customers: "phone_normalized",
  memberships: "member_code",
  leads: "source_record_id",
  transactions: "source_record_id",
  content_metrics: "platform,account_name,external_id",
  promotions: "source_record_id",
  marketing_cost_records: "source_record_id",
  baseline_metrics: "metric_code,period_start,period_end,source_file"
};

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer)).map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: ArrayBuffer | string) {
  const data = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

type DynamicUpsertClient = {
  from: (table: string) => {
    upsert: (rows: Row[], options: { onConflict: string }) => PromiseLike<{ error: { message: string } | null }>;
  };
};

async function upsertInChunks(
  supabase: ReturnType<typeof createClient>,
  table: string,
  rows: Row[],
  onConflict: string,
  batchSize = 500
) {
  const client = supabase as unknown as DynamicUpsertClient;
  for (let start = 0; start < rows.length; start += batchSize) {
    const chunk = rows.slice(start, start + batchSize);
    const { error } = await client.from(table).upsert(chunk, { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

export default function ImportWizard() {
  const [file, setFile] = useState<File | null>(null);
  const [pack, setPack] = useState<ImportPack | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState<string[]>([]);

  const counts = useMemo(
    () => order.map((name) => ({ name, count: pack?.datasets?.[name]?.length ?? 0 })).filter((item) => item.count > 0),
    [pack]
  );

  async function readFile(nextFile: File | null) {
    setFile(nextFile);
    setPack(null);
    setError("");
    setResult([]);
    if (!nextFile) return;
    if (nextFile.size > 20 * 1024 * 1024) {
      setError("Ukuran file melebihi batas 20 MB.");
      return;
    }
    try {
      const parsed = JSON.parse(await nextFile.text()) as ImportPack;
      if (parsed.version !== 1 || !parsed.datasets || typeof parsed.datasets !== "object") {
        throw new Error("Format import pack tidak dikenali. Gunakan paket JSON Khairunnisa versi 1.");
      }
      setPack(parsed);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "File tidak dapat dibaca.");
    }
  }

  async function runImport() {
    if (!file || !pack || busy) return;
    setBusy(true);
    setError("");
    setResult([]);
    const summary: string[] = [];
    const batchIds: Partial<Record<DatasetName, string>> = {};
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Sesi login tidak valid. Silakan login ulang.");

      const fileHash = await sha256(await file.arrayBuffer());
      const issues = pack.data_quality_notes ?? [];

      for (const name of order) {
        const rows = pack.datasets[name] ?? [];
        if (!rows.length) continue;
        setProgress(`Menyiapkan ${name}: ${rows.length.toLocaleString("id-ID")} baris`);
        const sourceFile = pack.dataset_sources?.[name] ?? file.name;
        const batchChecksum = `${fileHash}:${name}`;
        const period = pack.dataset_periods?.[name] ?? {};

        const { data: existing, error: lookupError } = await supabase
          .from("import_batches")
          .select("id,status")
          .eq("file_checksum", batchChecksum)
          .eq("source_type", sourceTypes[name])
          .maybeSingle();
        if (lookupError) throw new Error(`Pemeriksaan batch ${name}: ${lookupError.message}`);

        let batchId = existing?.id as string | undefined;
        if (existing?.status === "completed") {
          batchIds[name] = batchId;
          summary.push(`${name}: sudah pernah diimpor, dilewati`);
          continue;
        }

        const batchPayload = {
          source_file: sourceFile,
          source_type: sourceTypes[name],
          source_period_start: period.start ?? null,
          source_period_end: period.end ?? null,
          file_checksum: batchChecksum,
          total_rows: rows.length,
          imported_rows: 0,
          skipped_rows: 0,
          rejected_rows: 0,
          status: "preview",
          summary: pack.dataset_summaries?.[name] ?? {},
          created_by: authData.user.id
        };

        if (batchId) {
          const { error: updateError } = await supabase.from("import_batches").update(batchPayload).eq("id", batchId);
          if (updateError) throw new Error(`Pembaruan batch ${name}: ${updateError.message}`);
        } else {
          const { data: inserted, error: insertError } = await supabase.from("import_batches").insert(batchPayload).select("id").single();
          if (insertError || !inserted) throw new Error(`Pembuatan batch ${name}: ${insertError?.message ?? "ID batch tidak tersedia"}`);
          batchId = inserted.id;
        }
        batchIds[name] = batchId;

        let prepared: Row[] = rows.map((row) => ({ ...row, import_batch_id: batchId }));
        if (name === "campaigns") {
          prepared = prepared.map((row) => ({ ...row, created_by: authData.user.id }));
        }
        if (name === "customers") {
          prepared = prepared.map((row) => ({ ...row, consent_status: row.consent_status ?? "unknown", communication_opt_out: row.communication_opt_out ?? false, data_source_status: row.data_source_status ?? "unverified" }));
        }
        if (name === "leads") {
          prepared = prepared.map((row) => ({ ...row, created_by: authData.user.id, consent_status: row.consent_status ?? "unknown", communication_opt_out: row.communication_opt_out ?? false }));
        }
        if (name === "promotions" || name === "marketing_cost_records" || name === "baseline_metrics") {
          prepared = prepared.map((row) => ({ ...row, created_by: authData.user.id }));
        }

        if (name === "leads" || name === "transactions" || name === "memberships") {
          const customerMap = new Map<string, string>();
          for (let offset = 0; ; offset += 1000) {
            const { data, error: customerError } = await supabase
              .from("customers")
              .select("id,phone_normalized")
              .range(offset, offset + 999);
            if (customerError) throw new Error(`Pemetaan pelanggan: ${customerError.message}`);
            for (const customer of data ?? []) {
              if (customer.phone_normalized) customerMap.set(String(customer.phone_normalized), String(customer.id));
            }
            if (!data || data.length < 1000) break;
          }
          prepared = prepared.map((row) => {
            const customerId = row.customer_id ?? (row.phone_normalized ? customerMap.get(String(row.phone_normalized)) ?? null : null);
            if (name === "memberships" && !customerId) throw new Error("Membership tidak dapat diimpor: customer_id tidak ditemukan. Sertakan phone_normalized yang cocok dengan Master Customer.");
            return { ...row, customer_id: customerId };
          });
        }

        if (name === "promotions" || name === "marketing_cost_records") {
          const { data: campaignRows, error: campaignError } = await supabase.from("campaigns").select("id,campaign_code");
          if (campaignError) throw new Error(`Pemetaan campaign: ${campaignError.message}`);
          const campaignMap = new Map((campaignRows ?? []).map((row) => [String(row.campaign_code), String(row.id)]));
          prepared = prepared.map((row) => {
            const campaignCode = row.campaign_code ? String(row.campaign_code) : "";
            const rest: Row = { ...row };
            delete rest.campaign_code;
            return { ...rest, campaign_id: row.campaign_id ?? (campaignCode ? campaignMap.get(campaignCode) ?? null : null) };
          });
        }

        if (name === "transactions") {
          prepared = prepared.map((row) => ({
            ...row,
            revenue_eligible: false,
            financial_reconciliation_status: "unreconciled",
            source_system: row.source_system ?? "pdf_order_extract"
          }));
        }

        await upsertInChunks(supabase, tableNames[name], prepared, conflictTargets[name]);
        const warningRows = issues.filter((issue) => issue.dataset === name);
        if (warningRows.length) {
          const issuePayload = warningRows.map((issue) => ({
            batch_id: batchId,
            source_row_number: issue.row ?? null,
            severity: issue.severity ?? "warning",
            field_name: issue.field ?? null,
            issue_code: issue.code ?? "SOURCE_DATA_REVIEW",
            message: issue.message
          }));
          const { error: issueError } = await supabase.from("import_issues").insert(issuePayload);
          if (issueError) throw new Error(`Pencatatan isu ${name}: ${issueError.message}`);
        }

        const { error: completeError } = await supabase.from("import_batches").update({
          status: "completed",
          imported_rows: rows.length,
          rejected_rows: warningRows.filter((issue) => issue.severity === "error").length,
          summary: pack.dataset_summaries?.[name] ?? {}
        }).eq("id", batchId);
        if (completeError) throw new Error(`Penyelesaian batch ${name}: ${completeError.message}`);

        summary.push(`${name}: ${rows.length.toLocaleString("id-ID")} baris berhasil diproses`);
        setResult([...summary]);
      }

      setProgress("Import selesai. Tidak ada data lama yang dihapus.");
      setResult(summary);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Import gagal. Data yang sudah berhasil diproses tetap tersimpan dan dapat diulang secara idempoten.");
      setProgress("Proses berhenti; periksa ringkasan batch sebelum mengulang.");
      setResult(summary);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Paket import baseline 2026</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Unggah paket JSON yang sudah disiapkan dari sumber 2026. File dibaca di browser dan dikirim langsung ke Supabase menggunakan sesi Management; file tidak disimpan di server aplikasi.
        </p>
        <label className="mt-4 block text-sm font-semibold text-slate-700">
          File import pack (.json)
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={(event) => readFile(event.target.files?.[0] ?? null)}
            className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal"
          />
        </label>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      {pack && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">Pratinjau data</h2>
              <p className="mt-1 text-xs text-slate-500">{file?.name} · Paket versi {pack.version}</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Siap diperiksa</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {counts.map((item) => (
              <div key={item.name} className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{item.name.replace(/_/g, " ")}</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{item.count.toLocaleString("id-ID")}</p>
                <p className="text-[11px] text-slate-400">baris</p>
              </div>
            ))}
          </div>
          {!!pack.data_quality_notes?.length && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-sm font-bold text-amber-900">Catatan kualitas data</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-900">
                {pack.data_quality_notes.map((note, index) => <li key={index}>{note.message}</li>)}
              </ul>
            </div>
          )}
          <div className="mt-5 rounded-xl border border-slate-200 p-4 text-xs leading-5 text-slate-600">
            <p><strong>Perlindungan data:</strong> persetujuan komunikasi akan tetap unknown jika tidak ada bukti consent. Data order hasil ekstraksi tidak otomatis dihitung sebagai pendapatan. Import menggunakan upsert dan tidak menghapus data yang sudah ada.</p>
          </div>
          <button
            type="button"
            onClick={runImport}
            disabled={busy || counts.length === 0}
            className="mt-5 w-full rounded-xl bg-[#174b62] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Mengimpor data…" : "Mulai import ke Supabase"}
          </button>
        </section>
      )}

      {(progress || result.length > 0) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Status import</h2>
          {progress && <p className="mt-2 text-sm text-slate-600">{progress}</p>}
          {result.length > 0 && <ul className="mt-3 space-y-1 text-xs text-slate-600">{result.map((line) => <li key={line}>• {line}</li>)}</ul>}
        </section>
      )}
    </div>
  );
}
