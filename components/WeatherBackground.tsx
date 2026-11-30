import { getWeatherInfo, type WeatherCategory } from "@/lib/weather";

/**
 * گرادیان‌های پس‌زمینه برای هر دستهٔ وضعیت هوا، جداگانه برای روز و شب.
 * نام کلاس‌ها باید کامل نوشته شوند (نه به‌صورت پویا ساخته شوند) تا Tailwind
 * بتواند هنگام build آن‌ها را پیدا کند.
 */
const GRADIENTS: Record<WeatherCategory, { day: string; night: string }> = {
  clear: {
    day: "from-sky-400 via-sky-500 to-blue-700",
    night: "from-slate-950 via-indigo-950 to-blue-900",
  },
  "partly-cloudy": {
    day: "from-sky-400 via-blue-500 to-indigo-600",
    night: "from-slate-950 via-slate-900 to-indigo-900",
  },
  cloudy: {
    day: "from-slate-400 via-slate-500 to-slate-700",
    night: "from-gray-950 via-slate-900 to-slate-800",
  },
  fog: {
    day: "from-stone-400 via-slate-400 to-slate-600",
    night: "from-gray-950 via-stone-900 to-slate-800",
  },
  drizzle: {
    day: "from-slate-500 via-sky-700 to-slate-800",
    night: "from-slate-950 via-sky-950 to-slate-900",
  },
  rain: {
    day: "from-slate-600 via-blue-800 to-slate-900",
    night: "from-gray-950 via-blue-950 to-slate-900",
  },
  snow: {
    day: "from-sky-200 via-slate-400 to-blue-600",
    night: "from-slate-900 via-slate-800 to-indigo-950",
  },
  storm: {
    day: "from-slate-700 via-violet-900 to-gray-900",
    night: "from-black via-violet-950 to-slate-950",
  },
};

interface WeatherBackgroundProps {
  /** کد WMO وضعیت فعلی؛ اگر هنوز داده‌ای نیامده باشد undefined است */
  code?: number;
  isDay?: boolean;
}

/**
 * پس‌زمینهٔ پویای تمام‌صفحه.
 * رنگ گرادیان بر اساس وضعیت هوا و روز/شب بودن تغییر می‌کند. با تغییر
 * `key`، React یک لایهٔ جدید می‌سازد که با انیمیشن محو شدن ظاهر می‌شود؛
 * این‌طوری تغییر رنگ پس‌زمینه ناگهانی نیست.
 * چند لکهٔ نورانی محو هم برای عمق‌دادن به جلوهٔ شیشه‌ای اضافه شده است.
 */
export default function WeatherBackground({
  code,
  isDay = true,
}: WeatherBackgroundProps) {
  // تا وقتی داده نیامده، از حالت «صاف» استفاده می‌کنیم
  const category = code === undefined ? "clear" : getWeatherInfo(code).category;
  const gradient = GRADIENTS[category][isDay ? "day" : "night"];

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden">
      <div
        key={gradient}
        className={`absolute inset-0 animate-bg-in bg-gradient-to-br ${gradient}`}
      />
      {/* لکه‌های نورانی تزئینی */}
      <div className="absolute -top-32 -right-24 size-96 rounded-full bg-white/15 blur-3xl" />
      <div className="absolute bottom-0 -left-32 size-[28rem] rounded-full bg-white/10 blur-3xl" />
      {isDay && category === "clear" && (
        <div className="absolute top-10 left-1/4 size-72 rounded-full bg-amber-200/25 blur-3xl" />
      )}
    </div>
  );
}
