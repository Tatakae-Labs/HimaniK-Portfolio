export function SliderSkeleton() {
  return (
    <div className="w-full" aria-busy="true" aria-label="Loading showcase">
      <div className="relative flex h-[320px] w-full items-center justify-center overflow-hidden sm:h-[430px] lg:h-[520px]">
        <div className="skeleton absolute left-[-10%] hidden aspect-[16/9] w-[55%] border border-white/5 opacity-40 sm:block" />
        <div className="skeleton relative z-10 aspect-[16/9] w-[88%] max-w-4xl border border-white/10 sm:w-[76%] lg:w-[70%]">
          <div className="absolute left-6 top-6 h-6 w-36 bg-white/10" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2.5">
              <div className="h-3 w-32 bg-white/10" />
              <div className="h-8 w-64 bg-white/15" />
              <div className="h-3 w-44 bg-white/10" />
            </div>
            <div className="h-10 w-36 bg-white/15" />
          </div>
        </div>
        <div className="skeleton absolute right-[-10%] hidden aspect-[16/9] w-[55%] border border-white/5 opacity-40 sm:block" />
      </div>

      <div className="mx-auto mt-6 flex max-w-4xl items-center justify-between gap-6 px-2">
        <div className="flex flex-1 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-[2px] flex-1" />
          ))}
        </div>
        <div className="flex gap-3">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="skeleton h-10 w-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 3 }) {
  return (
    <div
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading projects"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden border border-white/10 bg-[#141414]">
          <div className="skeleton aspect-[16/9] w-full" />
          <div className="flex items-start justify-between gap-4 border-t border-white/10 p-5">
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-3/4" />
              <div className="skeleton h-3 w-1/2" />
            </div>
            <div className="space-y-2">
              <div className="skeleton h-3 w-16" />
              <div className="skeleton ml-auto h-3 w-10" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 border border-[#262626] bg-[#141414] p-5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-[#1F1F1F] pb-3 last:border-b-0 last:pb-0">
          <div className="skeleton h-4 w-4" />
          <div className="skeleton h-10 w-16 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-1/3" />
            <div className="skeleton h-2.5 w-1/5" />
          </div>
          <div className="skeleton h-5 w-20" />
          <div className="skeleton h-5 w-16" />
        </div>
      ))}
    </div>
  );
}
