import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getModule, moduleAccess, moduleRoles, type DataPanel, type ModuleField } from "@/lib/modules";
import { saveModuleRecord } from "../actions";

export const dynamic = "force-dynamic";

async function FieldInput({ field, options }: { field: ModuleField; options?: { value: string; label: string }[] }) {
  const common = { name: field.name, required: field.required, placeholder: field.placeholder, className: "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#174b62]" };
  if (field.type === "textarea") return <textarea {...common} rows={3}/>;
  if (field.type === "select") return <select {...common} defaultValue=""><option value="">Pilih {field.label.toLowerCase()}</option>{(options ?? field.options?.map((v) => ({value:v,label:v.replaceAll("_"," ")})) ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>;
  return <input {...common} type={field.type} min={field.min} max={field.max} step={field.step}/>;
}

const searchableFields: Record<string, string[]> = {
  customers: ["customer_code","full_name","phone","phone_normalized"],
  leads: ["lead_code","lead_name","phone_raw","source","branch_code"],
  transactions: ["source_order_number","branch_code","order_status","payment_status","source_system"],
  content_metrics: ["account_name","account_username","content_type","external_id"],
  campaigns: ["campaign_code","name","business_unit","source_status"],
  promotions: ["promo_code","description","branch_channel","target_segment"],
  marketing_cost_records: ["cost_code","category","description","business_unit"],
  baseline_metrics: ["metric_code","metric_name","data_status"],
  memberships: ["member_code","branch_code","tier","status"],
  customer_interactions: ["channel","direction","summary","outcome"],
  programs: ["code","name"],
  activities: ["activity_code","name","status"],
  kpi_actuals: ["notes"],
  action_plans: ["finding","root_cause","corrective_action","status"],
  budgets: ["approval_status"],
  expense_transactions: ["description","vendor","commitment_status"]
};

async function Panel({ panel, moduleSlug, supabase, role, searchParams }: { panel: DataPanel; moduleSlug: string; supabase: Awaited<ReturnType<typeof createClient>>; role: string; searchParams: Record<string,string|string[]|undefined> }) {
  const pageParam = searchParams[`p_${panel.table}`];
  const searchParam = searchParams[`q_${panel.table}`];
  const requestedPage = Math.max(1, Number(Array.isArray(pageParam) ? pageParam[0] : pageParam) || 1);
  const rawSearch = (Array.isArray(searchParam) ? searchParam[0] : searchParam) ?? "";
  const searchTerm = rawSearch.replace(/[%,_().]/g, " ").replace(/\s+/g, " ").trim().slice(0,80);
  const pageSize = 50;
  let query = supabase.from(panel.table).select("*", {count:"exact"}).order(panel.orderBy ?? "created_at", {ascending:false});
  const fields = searchableFields[panel.table] ?? [];
  if (searchTerm && fields.length) {
    const filter = fields.map((field) => `${field}.ilike.%${searchTerm}%`).join(",");
    query = query.or(filter);
  }
  const { data, error, count } = await query.range((requestedPage-1)*pageSize, requestedPage*pageSize-1);
  const totalPages = Math.max(1,Math.ceil((count ?? 0)/pageSize));
  const currentPage = requestedPage;
  const canPrevious = currentPage > 1;
  const canNext = currentPage < totalPages;
  const pageHref = (page:number) => {
    const params = new URLSearchParams();
    if (searchTerm) params.set(`q_${panel.table}`,searchTerm);
    params.set(`p_${panel.table}`,String(page));
    return `/modules/${moduleSlug}?${params.toString()}`;
  };
  const refs = new Map<string,{value:string;label:string}[]>();
  for (const field of panel.fields.filter((f) => f.optionsTable)) {
    if (!field.optionsTable) continue;
    const valueKey = field.optionValue ?? "id";
    const labelKey = field.optionLabel ?? "name";
    const { data: refRows } = await supabase.from(field.optionsTable).select(valueKey + "," + labelKey).limit(100);
    const optionRows = (refRows ?? []) as unknown as Record<string, unknown>[];
    refs.set(field.name, optionRows.map((row) => ({value:String(row[valueKey]),label:String(row[labelKey] ?? row[valueKey])})));
  }
  const configuredSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const actualProjectRef = configuredSupabaseUrl ? new URL(configuredSupabaseUrl).hostname.split(".")[0] : "";
  const expectedProjectRef = process.env.STAGING_SUPABASE_PROJECT_REF;
  const canWriteOnIsolatedStaging =
    process.env.APP_DATA_ENV === "staging" &&
    Boolean(expectedProjectRef) &&
    actualProjectRef === expectedProjectRef &&
    process.env.VERCEL_ENV !== "production" &&
    actualProjectRef !== "dbfiannawsefzxpvxpik";
  const canWrite = (moduleRoles[panel.table] ?? []).includes(role) && canWriteOnIsolatedStaging;
  return <section className="overflow-hidden rounded-2xl border border-[#e7edf1] bg-white shadow-sm">
    <div className="border-b border-[#edf1f3] px-5 py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{panel.title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{panel.description}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">{count ?? 0} data · halaman {currentPage}/{totalPages}</span></div>
    {fields.length>0 && <form method="get" action={`/modules/${moduleSlug}`} className="mt-4 flex max-w-xl gap-2"><input type="search" name={`q_${panel.table}`} defaultValue={rawSearch} placeholder={`Cari ${panel.title.toLowerCase()}…`} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"/><button className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#174b62]">Cari</button></form>}</div>
    {canWrite && <details className="border-b border-[#edf1f3] px-5 py-4"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#174b62]"><PlusCircle size={17}/> Tambah data</summary><form action={saveModuleRecord} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><input type="hidden" name="module" value={moduleSlug}/><input type="hidden" name="table" value={panel.table}/>{panel.fields.filter((field) => !field.hidden).map((field) => <label key={field.name} className="block text-xs font-semibold text-slate-600">{field.label}<FieldInput field={field} options={refs.get(field.name)}/></label>)}<div className="flex items-end"><button className="w-full rounded-lg bg-[#174b62] px-4 py-2.5 text-sm font-bold text-white">Simpan data</button></div></form></details>}
    <div className="overflow-x-auto"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{panel.columns.map((col) => <th key={col.key} className="whitespace-nowrap px-4 py-3 font-semibold">{col.label}</th>)}{canWrite && <th className="px-4 py-3">Ubah</th>}</tr></thead><tbody className="divide-y divide-slate-100">{(data ?? []).map((row: Record<string,unknown>) => <tr key={String(row.id)} className="align-top hover:bg-slate-50/70">{panel.columns.map((col) => <td key={col.key} className="max-w-64 px-4 py-3 text-slate-700">{typeof row[col.key] === "boolean" ? (row[col.key] ? "Ya" : "Tidak") : row[col.key] === null || row[col.key] === undefined ? "—" : String(row[col.key])}</td>)}{canWrite && <td className="px-4 py-3"><details><summary className="cursor-pointer font-semibold text-[#174b62]">Edit</summary><form action={saveModuleRecord} className="mt-2 min-w-64 space-y-2 rounded-lg border border-slate-200 bg-white p-3"><input type="hidden" name="module" value={moduleSlug}/><input type="hidden" name="table" value={panel.table}/><input type="hidden" name="record_id" value={String(row.id)}/>{panel.fields.filter((field) => !field.hidden).map((field) => <label key={field.name} className="block text-[11px] font-semibold text-slate-600">{field.label}{field.type === "textarea" ? <textarea name={field.name} rows={2} defaultValue={String(row[field.name] ?? "")} className="mt-1 w-full rounded border border-slate-200 p-2 text-xs"/> : field.type === "select" ? <select name={field.name} defaultValue={String(row[field.name] ?? "")} className="mt-1 w-full rounded border border-slate-200 p-2 text-xs"><option value="">—</option>{(refs.get(field.name) ?? field.options?.map((v) => ({value:v,label:v.replaceAll("_"," ")})) ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input name={field.name} type={field.type} defaultValue={row[field.name] === null || row[field.name] === undefined ? "" : field.type === "datetime-local" ? new Date(String(row[field.name])).toISOString().slice(0,16) : String(row[field.name])} min={field.min} max={field.max} step={field.step} className="mt-1 w-full rounded border border-slate-200 p-2 text-xs"/>}</label>)}<button className="w-full rounded bg-[#174b62] px-3 py-2 text-xs font-bold text-white">Simpan perubahan</button></form></details></td>}</tr>)}</tbody></table>{error && <p className="px-5 py-4 text-xs text-red-600">Data belum dapat dibaca: {error.message}</p>}{!error && (!data || data.length===0) && <p className="px-5 py-8 text-center text-xs text-slate-400">Belum ada data pada tabel ini.</p>}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      <span>Menampilkan {data?.length ?? 0} dari {count ?? 0} baris · Halaman {currentPage} dari {totalPages}</span>
      <div className="flex gap-2">
        <Link aria-disabled={!canPrevious} href={pageHref(Math.max(1,currentPage-1))} className={`rounded-lg border border-slate-200 px-3 py-2 font-semibold ${canPrevious ? "text-[#174b62] hover:bg-slate-50" : "pointer-events-none opacity-40"}`}>Sebelumnya</Link>
        <Link aria-disabled={!canNext} href={pageHref(Math.min(totalPages,currentPage+1))} className={`rounded-lg border border-slate-200 px-3 py-2 font-semibold ${canNext ? "text-[#174b62] hover:bg-slate-50" : "pointer-events-none opacity-40"}`}>Berikutnya</Link>
      </div>
    </div>
  </section>;
}

export default async function ModulePage({ params, searchParams }: { params: Promise<{slug:string}>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const {slug} = await params;
  const queryParams = await searchParams;
  const moduleConfig = getModule(slug);
  if (!moduleConfig) notFound();
  const supabase = await createClient();
  const {data:claimsData} = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) redirect("/login");
  const {data:roleData} = await supabase.from("user_roles").select("role,is_active").eq("user_id",claimsData.claims.sub).maybeSingle();
  if (!roleData?.is_active) return <main className="p-10">Akun belum memiliki peran aktif.</main>;
  if (!moduleAccess[slug]?.includes(roleData.role)) redirect("/");
  return <main className="min-h-screen"><header className="bg-[#123f54] text-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#e8c477]">KHAIRUNNISA · INTERNAL</p><p className="mt-1 text-lg font-bold">Marketing & CRM</p></div><Link href="/" className="text-sm text-white/80 hover:text-white">Dashboard</Link></div></header><div className="mx-auto max-w-7xl space-y-6 px-6 py-10"><Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#174b62]"><ArrowLeft size={16}/> Kembali ke dashboard</Link><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#a77928]">OPERATIONAL WORKSPACE</p><h1 className="mt-2 text-3xl font-extrabold">{moduleConfig.title}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{moduleConfig.description}</p></div>{moduleConfig.panels.map((panel)=><Panel key={panel.table} panel={panel} moduleSlug={slug} supabase={supabase} role={roleData.role} searchParams={queryParams}/>)}</div></main>;
}
