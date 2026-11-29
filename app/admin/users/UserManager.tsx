"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type AppUser = {
  user_id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  role: "management" | "spv" | "team" | null;
  display_name: string;
  is_active: boolean;
  branch_codes: string[];
};

const branches = ["AN", "CH", "FC", "GW", "PG", "PK"];

async function invokeAdmin(body: Record<string, unknown>) {
  const supabase = createClient();
  const { data, error: invokeError } = await supabase.functions.invoke("admin-users", { body });
  if (invokeError) throw new Error(invokeError.message);
  if (data?.error) throw new Error(String(data.error));
  return data;
}

export default function UserManager() {
  const mutationsDisabled = true;
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"team" | "spv">("team");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    invokeAdmin({ action: "list" })
      .then((data) => { if (active) setUsers((data.users ?? []) as AppUser[]); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Daftar pengguna gagal dimuat."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  function toggleBranch(code: string, values: string[], setter: (next: string[]) => void) {
    setter(values.includes(code) ? values.filter((value) => value !== code) : [...values, code]);
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("invite");
    setError("");
    setNotice("");
    try {
      await invokeAdmin({ action: "invite", email, display_name: displayName, role, branch_codes: selectedBranches });
      setEmail("");
      setDisplayName("");
      setSelectedBranches([]);
      setNotice("Undangan berhasil dikirim. Pengguna harus menerima undangan melalui email dan menyelesaikan aktivasi akun.");
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Undangan gagal dikirim.");
    } finally {
      setBusy("");
    }
  }

  async function saveUser(user: AppUser) {
    setBusy(user.user_id);
    setError("");
    setNotice("");
    try {
      await invokeAdmin({
        action: "update",
        user_id: user.user_id,
        display_name: user.display_name || user.email.split("@")[0],
        role: user.role ?? "team",
        is_active: user.is_active,
        branch_codes: user.branch_codes
      });
      setNotice(`Perubahan akun ${user.email} berhasil disimpan.`);
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Perubahan akun gagal disimpan.");
    } finally {
      setBusy("");
    }
  }

  async function deactivateUser(user: AppUser) {
    if (!window.confirm(`Nonaktifkan akses dashboard untuk ${user.email}? Akun Auth dan riwayat datanya tidak akan dihapus.`)) return;
    setBusy(user.user_id);
    setError("");
    setNotice("");
    try {
      await invokeAdmin({ action: "deactivate", user_id: user.user_id });
      setNotice(`Akses ${user.email} berhasil dinonaktifkan.`);
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Akun gagal dinonaktifkan.");
    } finally {
      setBusy("");
    }
  }

  function updateUser(userId: string, update: Partial<AppUser>) {
    setUsers((current) => current.map((user) => user.user_id === userId ? { ...user, ...update } : user));
  }

  return (
    <div className="space-y-6">
      <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">Mode staging aman: daftar pengguna hanya dapat dilihat. Undangan, perubahan role/cabang, dan penonaktifan akun dinonaktifkan sampai proyek Supabase staging terpisah diverifikasi.</p>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Undang pengguna baru</h2>
        <p className="mt-1 text-sm text-slate-600">Akun dibuat melalui undangan email. Password ditentukan sendiri oleh pengguna saat aktivasi.</p>
        <form onSubmit={invite} className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Email
            <input type="email" required disabled={mutationsDisabled} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-normal" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Nama tampilan
            <input required minLength={2} maxLength={80} disabled={mutationsDisabled} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-normal" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Role
            <select disabled={mutationsDisabled} value={role} onChange={(event) => setRole(event.target.value as "team" | "spv")} className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-normal">
              <option value="team">Team</option>
              <option value="spv">SPV</option>
            </select>
          </label>
          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-700">Cakupan cabang</legend>
            <div className="mt-1 flex flex-wrap gap-3">
              {branches.map((code) => (
                <label key={code} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" disabled={mutationsDisabled} checked={selectedBranches.includes(code)} onChange={() => toggleBranch(code, selectedBranches, setSelectedBranches)} />
                  {code}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="md:col-span-2">
            <button disabled={mutationsDisabled || busy === "invite" || selectedBranches.length === 0} className="rounded-xl bg-[#174b62] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
              {busy === "invite" ? "Mengirim undangan…" : "Kirim undangan"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900">Pengguna terdaftar</h2>
            <p className="mt-1 text-sm text-slate-600">Akses cabang menentukan baris CRM, leads, transaksi, membership, dan biaya yang dapat dilihat SPV/Team.</p>
          </div>
          <button type="button" onClick={() => setRefreshKey((value) => value + 1)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">Muat ulang</button>
        </div>
        {loading ? <p className="mt-5 text-sm text-slate-500">Memuat pengguna…</p> : users.length === 0 ? <p className="mt-5 text-sm text-slate-500">Belum ada pengguna.</p> : (
          <div className="mt-4 space-y-4">
            {users.map((user) => (
              <article key={user.user_id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{user.display_name || user.email}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Login terakhir: {user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString("id-ID") : "Belum pernah login"}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{user.is_active ? "Aktif" : "Tidak aktif"}</span>
                </div>
                {user.role === "management" ? (
                  <p className="mt-3 text-xs font-semibold text-[#174b62]">Akun Management utama — perubahan role/status dilindungi.</p>
                ) : (
                  <>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <label className="text-xs font-semibold text-slate-600">Nama tampilan
                        <input disabled={mutationsDisabled} value={user.display_name} onChange={(event) => updateUser(user.user_id, { display_name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm font-normal" />
                      </label>
                      <label className="text-xs font-semibold text-slate-600">Role
                        <select disabled={mutationsDisabled} value={user.role ?? "team"} onChange={(event) => updateUser(user.user_id, { role: event.target.value as "team" | "spv" })} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm font-normal">
                          <option value="team">Team</option>
                          <option value="spv">SPV</option>
                        </select>
                      </label>
                    </div>
                    <fieldset className="mt-3 rounded-lg border border-slate-200 p-3">
                      <legend className="px-1 text-xs font-semibold text-slate-600">Cakupan cabang</legend>
                      <div className="flex flex-wrap gap-3">
                        {branches.map((code) => (
                          <label key={code} className="flex items-center gap-2 text-xs text-slate-700">
                            <input type="checkbox" disabled={mutationsDisabled} checked={user.branch_codes.includes(code)} onChange={() => updateUser(user.user_id, { branch_codes: user.branch_codes.includes(code) ? user.branch_codes.filter((item) => item !== code) : [...user.branch_codes, code] })} />
                            {code}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <input type="checkbox" disabled={mutationsDisabled} checked={user.is_active} onChange={(event) => updateUser(user.user_id, { is_active: event.target.checked })} />
                      Akses dashboard aktif
                    </label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => saveUser(user)} disabled={mutationsDisabled || busy === user.user_id || user.branch_codes.length === 0} className="rounded-lg bg-[#174b62] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy === user.user_id ? "Menyimpan…" : "Simpan perubahan"}</button>
                      {user.is_active && <button type="button" onClick={() => deactivateUser(user)} disabled={mutationsDisabled || busy === user.user_id} className="rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Nonaktifkan akses</button>}
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <strong>Aturan akses:</strong> Management memiliki kendali penuh. SPV hanya melihat cabang yang ditetapkan. Team hanya melihat pelanggan/leads yang ditugaskan dalam cabang yang menjadi cakupannya. Menonaktifkan akses tidak menghapus akun Auth atau data historis.
      </section>
    </div>
  );
}
