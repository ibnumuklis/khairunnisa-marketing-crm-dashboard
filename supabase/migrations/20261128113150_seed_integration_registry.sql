-- Seed integration connection status only; never store API secrets in this table.
INSERT INTO public.integration_connections (provider,display_name,status,account_label,config)
VALUES
 ('metricool','Metricool / Social Analytics','needs_action','Brand Khairunnisa belum menghubungkan akun sosial','{"next_step":"Hubungkan akun Instagram/Facebook/YouTube pada Metricool, lalu siapkan API token untuk sinkronisasi dashboard."}'::jsonb),
 ('meta_graph_api','Meta Graph API / Instagram','needs_action','Belum ada koneksi API terverifikasi','{"next_step":"Memerlukan Meta Developer App, Business Manager, akun Instagram Professional, izin dan token OAuth."}'::jsonb),
 ('whatsapp_cloud_api','WhatsApp Business Cloud API','needs_action','Belum ada koneksi API terverifikasi','{"next_step":"Memerlukan WhatsApp Business Account, nomor bisnis, Meta App, token dan webhook."}'::jsonb),
 ('google_analytics_4','Google Analytics 4','needs_action','Property belum dihubungkan','{"next_step":"Memerlukan GA4 Property ID dan OAuth/API credentials."}'::jsonb),
 ('google_ads','Google Ads','needs_action','Customer account belum dihubungkan','{"next_step":"Memerlukan Google Ads Customer ID, Developer Token dan OAuth credentials."}'::jsonb),
 ('ipos5_professional','iPOS 5 Professional','needs_action','Sumber transaksi belum dihubungkan','{"next_step":"Perlu validasi kemampuan ekspor/API dan akses database iPOS 5 Professional."}'::jsonb),
 ('membership_source','Membership / Kartu Member','needs_action','Data anggota individual belum tersedia','{"next_step":"Memerlukan daftar anggota, kode member, status, tanggal daftar dan transaksi member."}'::jsonb),
 ('finance_source','Finance / Accounting','needs_action','Rekonsiliasi keuangan belum tersedia','{"next_step":"Memerlukan data aktual biaya, bukti pengeluaran dan mapping akun biaya."}'::jsonb)
ON CONFLICT (provider) DO UPDATE SET
 display_name=EXCLUDED.display_name,
 status=CASE WHEN public.integration_connections.status='connected' THEN 'connected' ELSE EXCLUDED.status END,
 account_label=COALESCE(public.integration_connections.account_label,EXCLUDED.account_label),
 config=EXCLUDED.config,
 updated_at=now();
