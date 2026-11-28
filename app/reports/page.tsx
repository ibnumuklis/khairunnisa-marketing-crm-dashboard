import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BarChart3, ClipboardList, Megaphone, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function countRows(supabase: Awaited<ReturnType<typeof createClient>>, table: string) {
  const { count, error } = await supabase.from(table).select("id", {count:"exact",head:true});
  return error ? null : (count ?? 0);
}

export default async function ReportsPage() {
  const supabase = await createClient();
  const {data:claimsData} = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) redirect("/login");
  const {data:roleData} = await supabase.from("user_roles").select("role,is_active").eq("user_id",claimsData.claims.sub).maybeSingle();
  if (!roleData?.is_active) redirect("/not-authorized");

  const [programs,activities,campaigns,leads,customers,memberships,contents,actions,budgets,expenses] = await Promise.all([
    countRows(supabase,"programs"),countRows(supabase,"activities"),countRows(supabase,"campaigns"),countRows(supabase,"leads"),
    countRows(supabase,"customers"),countRows(supabase,"memberships"),countRows(supabase,"content_metrics"),countRows(supabase,"action_plans"),
    ["spv","management"].includes(roleData.role)?countRows(supabase,"budgets"):Promise.resolve(null),
    ["spv","management"].includes(roleData.role)?countRows(supabase,"expense_transactions"):Promise.resolve(null)
  ]);
  const cards = [
    ["Program aktif",programs,ClipboardList],["Aktivitas terpantau",activities,BarChart3],["Campaign",campaigns,Megaphone],
    ["Leads",leads,Users],["Pelanggan",customers,Users],["Membership",memberships,Users],["Konten terukur",contents,BarChart3],
    ["Tindakan korektif",actions,ClipboardList],["Pos anggaran",budgets,BarChart3],["Catatan biaya",expenses,BarChart3]
  ] as const;
  return <main className="min-h-screen"><header className="bg-[#123f54] text-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#e8c477]">KHAIRUNNISA · INTERNAL</p><p className="mt-1 text-lg font-bold">Performance Reporting</p></div><Link href="/" className="text-sm text-white/80">Dashboard</Link></div></header><section className="mx-auto max-w-7xl px-6 py-10"><Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Kembali</Link><p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-[#a77928]">MANAGEMENT INFORMATION</p><h1 className="mt-2 text-3xl font-extrabold">Ringkasan Kinerja</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Jumlah catatan yang dapat dibaca oleh peran Anda. Angka ini merupakan hitungan database, bukan bukti capaian KPI atau hasil bisnis.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([label,value,Icon])=><div key={label} className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-sm"><Icon size={18} className="text-[#174b62]"/><p className="mt-4 text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-extrabold">{value===null?"Terbatas":value}</p></div>)}</div><div className="mt-8 rounded-2xl border border-[#eadfca] bg-[#fffaf0] p-5"><h2 className="font-bold text-[#634b20]">Catatan interpretasi</h2><p className="mt-2 text-sm leading-6 text-[#806d4d]">Data pada laporan mengikuti Row Level Security. Team hanya melihat catatan yang menjadi kewenangannya; SPV dan Management memiliki cakupan lebih luas sesuai peran. Data POS, Meta, WhatsApp, dan sumber keuangan eksternal belum terhubung sehingga ringkasan belum dapat dipakai sebagai laporan final.</p></div></section></main>;
}
