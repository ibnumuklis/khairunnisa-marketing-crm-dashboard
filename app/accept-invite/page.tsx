"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AcceptInvitePage() {
  const [ready,setReady]=useState(false);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [message,setMessage]=useState("");
  const [loading,setLoading]=useState(false);

  useEffect(() => {
    const supabase=createClient();
    supabase.auth.getSession().then(({data}) => {
      setEmail(data.session?.user.email ?? "");
      setReady(Boolean(data.session));
      if (!data.session) setMessage("Sesi undangan tidak ditemukan atau sudah kedaluwarsa. Minta administrator mengirim ulang undangan.");
    });
  },[]);

  async function handleSubmit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (password.length < 12) { setMessage("Gunakan password minimal 12 karakter."); return; }
    if (password !== confirmPassword) { setMessage("Konfirmasi password tidak sama."); return; }
    setLoading(true);
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.updateUser({password});
      if(error) throw error;
      window.location.assign("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Password belum dapat disimpan.");
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-[#e7edf1] bg-white p-8 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a77928]">KHAIRUNNISA · INTERNAL</p>
      <h1 className="mt-3 text-2xl font-extrabold">Aktivasi akun</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Buat password kerja yang kuat untuk menyelesaikan aktivasi undangan.</p>
      {email && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{email}</p>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">Password baru<input required minLength={12} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#174b62]" /></label>
        <label className="block text-sm font-semibold">Ulangi password<input required minLength={12} type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#174b62]" /></label>
        {message&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{message}</p>}
        <button disabled={!ready||loading} className="w-full rounded-xl bg-[#174b62] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?"Menyimpan…":"Aktifkan akun"}</button>
      </form>
    </section>
  </main>;
}
