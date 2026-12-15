/**
 * Shown instantly by Next while any (protected) admin page's server data
 * is loading (e.g. the dashboard's DB queries) -- covers the beat right
 * after login where the page would otherwise sit static and feel slow.
 */
export default function AdminLoading() {
  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <div className="vs-skeleton h-8 w-48 text-[#0c2747]" />
        <div className="vs-skeleton mt-2 h-4 w-64 text-[#0c2747]" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
            <div className="vs-skeleton h-3 w-20 text-[#0c2747]" />
            <div className="vs-skeleton mt-4 h-7 w-16 text-[#0c2747]" />
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
            <div className="vs-skeleton h-4 w-40 text-[#0c2747]" />
            <div className="vs-skeleton mt-4 h-40 w-full text-[#0c2747]" />
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-[#e3e8ef] bg-white p-5">
        <div className="vs-skeleton h-4 w-32 text-[#0c2747]" />
        <div className="mt-4 flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="vs-skeleton h-10 w-full text-[#0c2747]" />
          ))}
        </div>
      </div>
    </div>
  );
}
