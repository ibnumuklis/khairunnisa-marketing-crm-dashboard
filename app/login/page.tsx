"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [loading,setLoading]=useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setMessage("");
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error;
      window.location.assign("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login belum dapat diproses. Periksa konfigurasi aplikasi.");
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-[#e7edf1] bg-white p-8 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a77928]">KHAIRUNNISA · INTERNAL</p>
      <h1 className="mt-3 text-2xl font-extrabold">Masuk ke Dashboard</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Gunakan akun kerja yang telah didaftarkan oleh administrator.</p>
      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#174b62]" /></label>
        <label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#174b62]" /></label>
        {message&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-[#174b62] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?"Memproses…":"Masuk"}</button>
        <div className="text-right"><Link href="/forgot-password" className="text-xs font-semibold text-[#174b62] underline">Lupa password?</Link></div>
      </form>
      <p className="mt-6 text-xs leading-5 text-slate-400">Akses hanya untuk pengguna yang telah memperoleh akun dan izin. Jika belum memiliki akun, hubungi administrator.</p>
    </section>
  </main>;
}
