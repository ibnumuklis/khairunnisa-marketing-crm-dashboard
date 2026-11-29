export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl animate-pulse px-6 py-12">
      <div className="h-8 w-72 rounded bg-slate-200" />
      <div className="mt-4 h-4 w-96 max-w-full rounded bg-slate-100" />
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-36 rounded-2xl border border-slate-100 bg-white" />
        ))}
      </div>
    </main>
  );
}
