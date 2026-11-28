"use client";

import { useEffect } from "react";

export default function ErrorPage({error,reset}:{error:Error & {digest?:string};reset:()=>void}) {
  useEffect(()=>{console.error("Dashboard error:",error)},[error]);
  return <main className="flex min-h-screen items-center justify-center px-6"><section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-bold">Terjadi kendala</h1><p className="mt-3 text-sm leading-6 text-slate-500">Permintaan belum dapat diselesaikan. Coba kembali; jika berulang, hubungi administrator dengan kode referensi berikut.</p>{error.digest&&<p className="mt-3 break-all text-xs text-slate-400">Ref: {error.digest}</p>}<button onClick={()=>reset()} className="mt-6 rounded-lg bg-[#174b62] px-4 py-2 text-sm font-bold text-white">Coba lagi</button></section></main>;
}
