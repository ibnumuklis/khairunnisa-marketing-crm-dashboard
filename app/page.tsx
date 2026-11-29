import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, BarChart3, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, CircleDollarSign, ClipboardCheck, Database, LogOut, Megaphone, Plug, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/modules/actions";
import { moduleAccess } from "@/lib/modules";

const modules = [
  ["Program & Activity Tracker","Pantau enam program, PIC, tenggat, dan bukti pelaksanaan.","program-activity",Activity],
  ["KPI Management","Target, realisasi, capaian, dan validasi indikator.","kpi-management",ChartNoAxesCombined],
  ["Campaign Tracker","Campaign, leads, sumber akuisisi, dan konversi.","campaign-tracker",Megaphone],
  ["CRM Customer Management","Master pelanggan, validitas data, dan transaksi.","crm-customers",Users],
  ["Membership & Acquisition","Anggota, tier, status, dan sumber akuisisi.","membership",BriefcaseBusiness],
  ["Content Performance","Reach, impressions, views, dan interaksi konten.","content-performance",BarChart3],
  ["Budget Monitoring","Pagu disetujui, komitmen, realisasi, dan bukti biaya.","budget-monitoring",CircleDollarSign],
  ["Evaluation & Reporting","Temuan, akar masalah, tindakan korektif, dan tindak lanjut.","evaluation-reporting",ClipboardCheck]
] as const;

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {data:claimsData} = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) redirect("/login");
  const {data:roleData} = await supabase.from("user_roles").select("role,is_active").eq("user_id",claimsData.claims.sub).maybeSingle();
  if (!roleData?.is_active) return <main className="flex min-h-screen items-center justify-center p-6"><section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-bold">Akses belum diaktifkan</h1><p className="mt-3 text-sm leading-6 text-slate-500">Akun berhasil dikenali, tetapi belum memperoleh peran aktif. Administrator perlu menetapkan peran Team, SPV, atau Management.</p><form action="/auth/signout" method="post" className="mt-5"><button className="rounded-lg bg-[#174b62] px-4 py-2 text-sm font-bold text-white">Keluar</button></form></section></main>;
  const roleLabel = roleData.role === "management" ? "Management" : roleData.role === "spv" ? "SPV" : "Team";
  const [
    {count:programCount},
    {data:activityRows},
    {count:campaignCount},
    {count:customerCount},
    {count:leadCount},
    {count:membershipCount},
    {count:contentCount},
    {count:transactionCount},
    {count:orderExtractCount}
  ] = await Promise.all([
    supabase.from("programs").select("id",{count:"exact",head:true}).eq("is_active",true),
    supabase.from("activities").select("id,status,progress"),
    supabase.from("campaigns").select("id",{count:"exact",head:true}),
    supabase.from("customers").select("id",{count:"exact",head:true}),
    supabase.from("leads").select("id",{count:"exact",head:true}),
    supabase.from("memberships").select("id",{count:"exact",head:true}),
    supabase.from("content_metrics").select("id",{count:"exact",head:true}),
    supabase.from("transactions").select("id",{count:"exact",head:true}).eq("revenue_eligible",true),
    supabase.from("transactions").select("id",{count:"exact",head:true}).eq("source_system","pdf_order_extract").eq("revenue_eligible",false)
  ]);
  const activityCount=activityRows?.length??0;
  const completed=(activityRows??[]).filter((r)=>r.status==="completed").length;
  const avgProgress=activityCount?Math.round((activityRows??[]).reduce((sum,r)=>sum+Number(r.progress??0),0)/activityCount):0;
  const visibleMembershipCount=["spv","management"].includes(roleData.role) ? String(membershipCount??0) : "—";
  const visibleTransactionCount=["spv","management"].includes(roleData.role) ? String(transactionCount??0) : "—";
  const visibleModules = modules.filter(([, , slug]) => (moduleAccess[slug] ?? []).includes(roleData.role));
  return <main className="min-h-screen">
    <header className="bg-[#123f54] text-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5"><div><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#e8c477]">KHAIRUNNISA · INTERNAL</p><p className="mt-1 text-lg font-bold">Marketing & CRM</p></div><div className="flex items-center gap-4"><div className="text-right"><span className="rounded-full border border-white/20 px-3 py-1 text-xs">{roleLabel}</span><p className="mt-2 text-xs text-white/70">{claimsData.claims.email ?? "Pengguna terverifikasi"}</p></div><form action={signOut}><button aria-label="Keluar" className="rounded-lg border border-white/20 p-2 text-white/80 hover:bg-white/10"><LogOut size={17}/></button></form></div></div></header>
    <section className="mx-auto max-w-7xl px-6 py-12"><div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-amber-950">STAGING SAFE MODE · READ ONLY</p><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-amber-800">Database write OFF</span></div><p className="mt-1 text-xs leading-5 text-amber-900">Lingkungan ini digunakan untuk pengujian tampilan dan pembacaan data. Tambah, edit, import, dan perubahan akun dinonaktifkan sampai Supabase staging yang terisolasi diverifikasi.</p></div>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-[#a77928]">PERFORMANCE MANAGEMENT</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Marketing & CRM Dashboard</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Pusat pemantauan program, aktivitas, pelanggan, campaign, dan anggaran Marketing Communication & CRM Khairunnisa.</p></div><div className="flex items-center gap-2 rounded-xl border border-[#e7edf1] bg-white px-4 py-3 text-sm text-slate-600"><CalendarDays size={17}/> Tahun 2027</div></div>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Program aktif",String(programCount??0),"Program kerja di database"],
          ["Aktivitas tercatat",String(activityCount),`${completed} aktivitas selesai`],
          ["Rata-rata progres",`${avgProgress}%`,"Berdasarkan aktivitas yang dapat diakses"],
          ["Campaign tercatat",String(campaignCount??0),"Campaign dalam database"],
          ["Master kontak",String(customerCount??0),"Bukan jumlah pelanggan aktif terverifikasi"],
          ["Leads tercatat",String(leadCount??0),"Perlu verifikasi nomor dan status"],
          ["Konten tercatat",String(contentCount??0),"Akun resmi dan kreator dipisahkan"],
          ["Membership / POS terverifikasi",`${visibleMembershipCount} / ${visibleTransactionCount}`,"Hanya data anggota dan transaksi yang tersedia"],
          ["Order PDF belum direkonsiliasi",String(["spv","management"].includes(roleData.role) ? orderExtractCount??0 : "—"),"Tidak dihitung sebagai pendapatan"]
        ].map(([label,value,note])=><div key={label} className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p></div>)}
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Modul aplikasi</h2><p className="mt-1 text-sm text-slate-500">Delapan area pengelolaan operasional.</p></div><div className="flex flex-wrap gap-2">{["spv","management"].includes(roleData.role) && <Link href="/admin/integrations" className="inline-flex items-center gap-2 rounded-xl border border-[#e7edf1] bg-white px-3 py-2 text-xs font-semibold text-[#174b62]"><Plug size={15}/> Integrasi</Link>}{roleData.role==="management" && <Link href="/admin/users" className="inline-flex items-center gap-2 rounded-xl border border-[#e7edf1] bg-white px-3 py-2 text-xs font-semibold text-[#174b62]"><Users size={15}/> Pengguna</Link>}{roleData.role==="management" && <Link href="/admin/import" className="inline-flex items-center gap-2 rounded-xl bg-[#174b62] px-3 py-2 text-xs font-semibold text-white"><Database size={15}/> Data Pack Validator</Link>}</div></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{visibleModules.map(([title,description,slug,Icon],index)=><Link href={`/modules/${slug}`} key={slug} className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f6] text-[#174b62]"><Icon size={20}/></span><span className="text-xs font-semibold text-slate-300">0{index+1}</span></div><h3 className="mt-5 text-sm font-bold">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{description}</p><p className="mt-4 text-xs font-semibold text-[#174b62]">Buka modul →</p></Link>)}</div>
      <div className="mt-10 rounded-2xl border border-[#eadfca] bg-[#fffaf0] p-5"><div className="flex items-start gap-3"><div className="mt-0.5 text-[#a77928]"><Activity size={19}/></div><div><h3 className="text-sm font-bold text-[#634b20]">Catatan data</h3><p className="mt-1 text-xs leading-5 text-[#806d4d]">Angka dashboard dihitung dari data yang dapat diakses oleh peran Anda. Integrasi POS, Meta, WhatsApp, dan sistem keuangan belum diaktifkan. Data transaksi dan anggaran tidak boleh dianggap lengkap sebelum sumber data dihubungkan dan direkonsiliasi.</p></div></div></div>
      <footer className="mt-12 border-t border-[#e7edf1] py-6 text-xs text-slate-400">Khairunnisa · Marketing Communication & CRM · Internal application</footer>
    </section>
  </main>;
}
