import Link from "next/link";
import { redirect } from "next/navigation";
import ImportWizard from "./ImportWizard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminImportPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: roleData, error } = await supabase
    .from("user_roles")
    .select("role,is_active")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !roleData?.is_active) redirect("/login");
  if (roleData.role !== "management") redirect("/");

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 bg-slate-50 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">Khairunnisa · Management</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Data Pack Validator</h1>
          <p className="mt-1 text-sm text-slate-600">Validasi lokal paket CRM, transaksi, leads, konten, campaign, promosi, dan biaya. Mode dry-run; tidak ada perubahan database.</p>
        </div>
        <Link href="/" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Kembali ke dashboard</Link>
      </div>
      <ImportWizard />
    </main>
  );
}
