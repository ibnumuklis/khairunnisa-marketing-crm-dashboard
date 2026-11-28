import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const setupLinks: Record<string, string | null> = {
  metricool: "https://app.metricool.com/brands/connections?blogId=8412982",
  meta_graph_api: "https://business.facebook.com/",
  whatsapp_cloud_api: "https://developers.facebook.com/apps/",
  google_analytics_4: "https://analytics.google.com/analytics/web/",
  google_ads: "https://ads.google.com/",
  ipos5_professional: null,
  membership_source: null,
  finance_source: null
};

const instructions: Record<string, string> = {
  metricool: "Hubungkan akun Instagram dan Facebook resmi Khairunnisa pada Metricool. Pastikan kedua brand yang benar dipilih; akun kreator harus dipisahkan dari akun resmi.",
  meta_graph_api: "Memerlukan Meta Developer App, Business Manager, akun Instagram Professional, izin API, token OAuth dan mekanisme refresh token.",
  whatsapp_cloud_api: "Memerlukan WhatsApp Business Account, nomor bisnis, Meta App, token akses, template pesan yang disetujui, serta webhook.",
  google_analytics_4: "Memerlukan GA4 Property ID, OAuth/API credentials dan izin akses ke properti yang benar.",
  google_ads: "Memerlukan Google Ads Customer ID, Developer Token, OAuth credentials dan persetujuan akses akun.",
  ipos5_professional: "Mulai dari ekspor transaksi terstruktur. Koneksi langsung baru dapat dibangun setelah versi, skema database, API atau mekanisme ekspor resmi diverifikasi.",
  membership_source: "Unggah daftar anggota individual beserta kode member, tanggal daftar, status aktif, tier dan riwayat transaksi member. Angka kartu dibuat bukan pengganti daftar anggota.",
  finance_source: "Hubungkan data aktual biaya dan bukti transaksi. Biaya operasional yang belum diklasifikasikan tidak boleh otomatis dianggap biaya marketing."
};

function statusStyle(status: string) {
  if (status === "connected") return "bg-emerald-50 text-emerald-700";
  if (status === "error") return "bg-red-50 text-red-700";
  if (status === "disabled") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-800";
}

export default async function IntegrationsPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: roleData, error: roleError } = await supabase
    .from("user_roles")
    .select("role,is_active")
    .eq("user_id", userId)
    .maybeSingle();

  if (roleError || !roleData?.is_active) redirect("/login");
  if (!["spv", "management"].includes(roleData.role)) redirect("/");

  const { data: integrations, error } = await supabase
    .from("integration_connections")
    .select("provider,display_name,status,account_label,last_synced_at,last_sync_status,last_error")
    .order("display_name");

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 bg-slate-50 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">Khairunnisa · Internal</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Integrasi Sistem</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Pusat status koneksi untuk sumber data marketing, CRM, transaksi, membership, dan keuangan. Status connected hanya boleh diberikan setelah sinkronisasi benar-benar diverifikasi.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {roleData.role === "management" && <Link href="/admin/import" className="rounded-xl bg-[#174b62] px-4 py-2 text-sm font-semibold text-white">Data Import Center</Link>}
          <Link href="/" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Kembali</Link>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Status integrasi tidak dapat dibaca: {error.message}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {(integrations ?? []).map((item) => (
          <article key={item.provider} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900">{item.display_name}</h2>
                <p className="mt-1 text-xs text-slate-500">{item.account_label ?? "Belum ada akun yang ditautkan"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(item.status)}`}>
                {item.status === "connected" ? "Terhubung" : item.status === "error" ? "Bermasalah" : item.status === "disabled" ? "Nonaktif" : "Perlu tindakan"}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{instructions[item.provider] ?? "Menunggu konfigurasi koneksi."}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-500">
                {item.last_synced_at ? `Sinkron terakhir: ${new Date(item.last_synced_at).toLocaleString("id-ID")}` : "Belum pernah sinkron"}
              </span>
              {setupLinks[item.provider] && (
                <a href={setupLinks[item.provider] as string} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#174b62] underline underline-offset-4">Buka pengaturan koneksi ↗</a>
              )}
            </div>
            {item.last_error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{item.last_error}</p>}
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="font-bold text-amber-950">Aturan keamanan integrasi</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-900">
          <li>API key, access token, refresh token, dan secret tidak disimpan di tabel konfigurasi yang dibaca browser.</li>
          <li>Sinkronisasi harus tercatat pada integration sync log dan dapat ditelusuri.</li>
          <li>Data transaksi yang belum direkonsiliasi tidak dihitung sebagai pendapatan atau ROI.</li>
          <li>Pesan pemasaran keluar hanya dapat diproses jika consent pelanggan terverifikasi.</li>
        </ul>
      </section>
    </main>
  );
}
