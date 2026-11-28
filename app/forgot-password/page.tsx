"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);

  async function handleSubmit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setMessage("");
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});
      if(error) throw error;
      setMessage("Jika email terdaftar, tautan pemulihan akan dikirim. Periksa kotak masuk dan folder spam.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Permintaan pemulihan gagal.");
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-[#e7edf1] bg-white p-8 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a77928]">KHAIRUNNISA · INTERNAL</p>
      <h1 className="mt-3 text-2xl font-extrabold">Pemulihan password</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Masukkan email akun kerja. Tautan pemulihan hanya berlaku sesuai masa berlaku yang ditetapkan Supabase.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#174b62]" /></label>
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-[#174b62] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?"Mengirim…":"Kirim tautan pemulihan"}</button>
      </form>
      <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-[#174b62] underline">Kembali ke login</Link>
    </section>
  </main>;
}
