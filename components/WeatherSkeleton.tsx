/**
 * اسکلت بارگذاری (Skeleton Loader)
 * ------------------------------------------------------------
 * تا زمانی که اطلاعات هواشناسی در حال دریافت است، به‌جای صفحهٔ خالی یا یک
 * چرخندهٔ ساده، طرح کلی همان بخش‌ها با بلوک‌های چشمک‌زن نمایش داده می‌شود.
 * این کار حس سریع‌تر بودن برنامه را می‌دهد و از پرش چیدمان جلوگیری می‌کند.
 */

/** یک بلوک خاکستری چشمک‌زن؛ واحد سازندهٔ همهٔ اسکلت‌ها. */
function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-white/15 ${className}`} />;
}

export default function WeatherSkeleton() {
  return (
    <div
      className="grid gap-5 lg:grid-cols-3"
      role="status"
      aria-label="در حال بارگذاری اطلاعات هواشناسی"
    >
      {/* ستون اصلی: کارت وضعیت فعلی، شاخص‌ها و پیش‌بینی ساعتی */}
      <div className="flex flex-col gap-5 lg:col-span-2">
        {/* کارت وضعیت فعلی */}
        <div className="glass rounded-3xl p-6 sm:p-8">
          <Bone className="h-7 w-40" />
          <Bone className="mt-3 h-4 w-56" />
          <div className="mt-8 flex items-center justify-between">
            <div>
              <Bone className="h-20 w-36" />
              <Bone className="mt-4 h-4 w-32" />
            </div>
            <Bone className="size-28 rounded-full" />
          </div>
          <div className="mt-8 flex gap-3">
            <Bone className="h-9 w-24 rounded-full" />
            <Bone className="h-9 w-24 rounded-full" />
          </div>
        </div>

        {/* شبکهٔ شاخص‌ها */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass rounded-2xl p-4">
              <Bone className="h-4 w-16" />
              <Bone className="mt-4 h-8 w-20" />
              <Bone className="mt-3 h-3 w-14" />
            </div>
          ))}
        </div>

        {/* پیش‌بینی ساعتی */}
        <div className="glass rounded-3xl p-5">
          <Bone className="h-5 w-32" />
          <div className="mt-4 flex gap-3 overflow-hidden">
            {Array.from({ length: 8 }).map((_, i) => (
              <Bone key={i} className="h-28 w-16 shrink-0 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>

      {/* ستون کناری: پیش‌بینی هفت‌روزه */}
      <div className="glass rounded-3xl p-5">
        <Bone className="h-5 w-36" />
        <div className="mt-4 flex flex-col gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Bone className="h-4 w-16" />
              <Bone className="size-7 rounded-full" />
              <Bone className="h-2 flex-1" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">در حال بارگذاری…</span>
    </div>
  );
}
