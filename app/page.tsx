import { Activity, BarChart3, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, CircleDollarSign, ClipboardCheck, Megaphone, Users } from "lucide-react";

const modules = [
  ["Program & Activity Tracker", "Pantau enam program, PIC, tenggat, dan bukti pelaksanaan.", Activity],
  ["Marketing & Content", "Reach, engagement, publikasi, dan performa kanal.", Megaphone],
  ["Campaign Performance", "Leads, transaksi, omzet teratribusi, dan efektivitas.", ChartNoAxesCombined],
  ["CRM & Customer Retention", "Database pelanggan, segmentasi, repeat purchase, dan reaktivasi.", Users],
  ["Membership & Acquisition", "Member, referral, partnership, dan konversi leads.", BriefcaseBusiness],
  ["Budget Monitoring", "Pagu, komitmen, realisasi, dan sisa anggaran.", CircleDollarSign],
  ["Evaluation & Action Plan", "Temuan, tindakan korektif, PIC, dan status.", ClipboardCheck],
  ["Monthly Reporting", "Ringkasan kinerja dan laporan untuk Management.", BarChart3]
] as const;

export default function Home() {
  return <main className="min-h-screen">
    <header className="bg-[#123f54] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#e8c477]">KHAIRUNNISA · INTERNAL</p><p className="mt-1 text-lg font-bold">Marketing & CRM</p></div>
        <span className="rounded-full border border-white/20 px-3 py-1 text-xs">Planning year 2027</span>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-[#a77928]">PERFORMANCE MANAGEMENT</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Marketing & CRM Dashboard</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Pusat pemantauan program, aktivitas, pelanggan, campaign, dan anggaran Marketing Communication & CRM Khairunnisa.</p></div>
        <div className="flex items-center gap-2 rounded-xl border border-[#e7edf1] bg-white px-4 py-3 text-sm text-slate-600"><CalendarDays size={17}/> Tahun 2027</div>
      </div>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Total pagu simulasi","Rp96.000.000","Menunggu persetujuan Management"],["Program strategis","6 program","Enam program kerja disepakati"],["Modul pemantauan","8 modul","Satu sumber data terintegrasi"],["Status aplikasi","Foundation","Pengembangan awal"]].map(([label,value,note])=><div key={label} className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p></div>)}
      </div>
      <div className="mt-10 flex items-center justify-between"><div><h2 className="text-xl font-bold">Modul aplikasi</h2><p className="mt-1 text-sm text-slate-500">Fondasi navigasi untuk delapan area pengelolaan.</p></div><span className="text-xs font-semibold text-slate-400">8 MODULES</span></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map(([title,description,Icon],index)=><article key={title} className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f6] text-[#174b62]"><Icon size={20}/></span><span className="text-xs font-semibold text-slate-300">0{index+1}</span></div><h3 className="mt-5 text-sm font-bold">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{description}</p></article>)}
      </div>
      <div className="mt-10 rounded-2xl border border-[#eadfca] bg-[#fffaf0] p-5"><div className="flex items-start gap-3"><div className="mt-0.5 text-[#a77928]"><Activity size={19}/></div><div><h3 className="text-sm font-bold text-[#634b20]">Mode fondasi — belum terhubung ke data operasional</h3><p className="mt-1 text-xs leading-5 text-[#806d4d]">Angka pagu Rp96 juta merupakan simulasi perencanaan, bukan realisasi. KPI, pelanggan, transaksi, dan biaya akan ditampilkan setelah skema database, hak akses, serta integrasi sumber data diverifikasi.</p></div></div></div>
      <footer className="mt-12 border-t border-[#e7edf1] py-6 text-xs text-slate-400">Khairunnisa · Marketing Communication & CRM · Internal application</footer>
    </section>
  </main>;
}
