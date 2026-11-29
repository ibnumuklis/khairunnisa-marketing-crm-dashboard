"use client";

import { useState } from "react";
import { validateImportPack, type ImportPackValidation } from "@/lib/import-pack-validation.js";

export default function ImportWizard() {
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [validation, setValidation] = useState<ImportPackValidation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function readFile(nextFile: File | null) {
    setFileName("");
    setFileSize(0);
    setValidation(null);
    setError("");
    if (!nextFile) return;

    if (nextFile.size > 20 * 1024 * 1024) {
      setError("Ukuran file melebihi batas validasi lokal 20 MB.");
      return;
    }

    setBusy(true);
    try {
      const parsed: unknown = JSON.parse(await nextFile.text());
      const result = validateImportPack(parsed);
      setFileName(nextFile.name);
      setFileSize(nextFile.size);
      setValidation(result);
      if (!result.valid) setError("Paket belum lolos pemeriksaan struktur. Perbaiki kesalahan berikut sebelum evaluasi ulang.");
    } catch {
      setError("File tidak dapat dibaca sebagai JSON yang valid.");
    } finally {
      setBusy(false);
    }
  }

  function clearPreview() {
    setFileName("");
    setFileSize(0);
    setValidation(null);
    setError("");
  }

  const counts = validation?.datasets ?? [];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">Mode aman · staging</p>
            <h2 className="mt-1 text-lg font-bold text-amber-950">Validasi Paket Data (Dry Run)</h2>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-800">Database write: OFF</span>
        </div>
        <p className="mt-3 text-sm leading-6 text-amber-950">
          Pusat ini hanya memeriksa struktur paket JSON secara lokal di browser. File dan isi baris tidak dikirim ke server aplikasi maupun Supabase. Tidak ada import batch, customer, transaksi, atau catatan lain yang dibuat.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Pilih paket untuk diperiksa</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Gunakan paket sintetis untuk pengujian. Jangan memilih file berisi data pelanggan asli selama proyek Supabase staging yang terisolasi belum tersedia dan diverifikasi.
        </p>
        <label className="mt-4 block text-sm font-semibold text-slate-700">
          File JSON (maksimum 20 MB)
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={(event) => readFile(event.target.files?.[0] ?? null)}
            className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal"
          />
        </label>
        {busy && <p role="status" className="mt-3 text-sm text-slate-500">Memeriksa struktur file di browser…</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      {validation && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Hasil validasi lokal</h2>
              <p className="mt-1 text-xs text-slate-500">{fileName} · {(fileSize / 1024).toFixed(1)} KB</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${validation.valid ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {validation.valid ? "Struktur valid" : "Perlu perbaikan"}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Total baris</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{validation.totalRows.toLocaleString("id-ID")}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Jenis dataset</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{counts.length}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Catatan sumber</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{validation.dataQualityNotesCount}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Kunci duplikat</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{counts.reduce((sum, item) => sum + item.duplicateKeys, 0)}</p>
            </div>
          </div>

          {validation.containsSensitiveData && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
              Paket mengandung jenis dataset pelanggan, prospek, membership, atau transaksi. Nilai data tidak ditampilkan dan tidak dikirim ke jaringan oleh validator ini. Gunakan hanya data sintetis untuk pengujian.
            </div>
          )}

          {counts.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Dataset</th>
                    <th className="px-3 py-2 text-right font-semibold">Baris</th>
                    <th className="px-3 py-2 text-right font-semibold">Kunci kosong</th>
                    <th className="px-3 py-2 text-right font-semibold">Duplikat</th>
                    <th className="px-3 py-2 text-right font-semibold">Struktur salah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {counts.map((item) => (
                    <tr key={item.name}>
                      <td className="px-3 py-2 font-medium text-slate-700">{item.name.replace(/_/g, " ")}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{item.rows.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{item.missingKeys}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{item.duplicateKeys}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{item.invalidRows}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {validation.errors.length > 0 && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <h3 className="text-sm font-bold text-red-900">Kesalahan struktur</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-red-800">
                {validation.errors.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-sm font-bold text-amber-900">Peringatan kualitas</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-900">
                {validation.warnings.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs leading-5 text-slate-500">Mode dry-run: 0 record dikirim · 0 perubahan database · 0 transaksi finansial</p>
            <button type="button" onClick={clearPreview} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Hapus pratinjau</button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Syarat sebelum import database diaktifkan</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
          <li>Proyek Supabase staging terpisah dari Production telah dibuat dan identitas project ref diverifikasi.</li>
          <li>Environment Preview hanya menggunakan kredensial Supabase staging.</li>
          <li>Pengujian Team, SPV, Management, RLS, backup, dan pemulihan selesai.</li>
          <li>Data sintetis lolos validasi dan rekonsiliasi tanpa menyentuh data pelanggan asli.</li>
        </ul>
      </section>
    </div>
  );
}
