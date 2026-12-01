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
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
        {/* کارت وضعیت فعلی */}
        <div className="glass rounded-3xl p-6 sm:p-8">
          <Bone className="h-7 w-40 max-w-full" />
          <Bone className="mt-3 h-4 w-56 max-w-full" />
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <Bone className="h-16 w-28 sm:h-20 sm:w-36" />
              <Bone className="mt-4 h-4 w-28 sm:w-32" />
            </div>
            <Bone className="size-24 shrink-0 rounded-full sm:size-28" />
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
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

        {/* شاخص کیفیت هوا */}
        <div className="glass rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <Bone className="h-5 w-28" />
            <Bone className="h-6 w-20 rounded-full" />
          </div>
          <Bone className="mt-4 h-8 w-24" />
          <Bone className="mt-4 h-2 w-full rounded-full" />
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
      <div className="glass min-w-0 rounded-3xl p-5">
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
