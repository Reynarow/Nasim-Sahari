import { CalendarDays } from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import {
  formatShortDate,
  formatTemp,
  formatWeekday,
  getWeatherInfo,
  toFaNumber,
  type DailyItem,
} from "@/lib/weather";

/**
 * پیش‌بینی هفت‌روزه.
 * ------------------------------------------------------------
 * برای هر روز: نام روز هفته (روز اول «امروز»)، تاریخ شمسی، آیکون وضعیت،
 * احتمال بارش (اگر قابل‌توجه باشد) و بازهٔ دمای کمینه تا بیشینه.
 *
 * نوار دما: کمینه و بیشینهٔ کل هفته به‌عنوان دو سر بازه در نظر گرفته
 * می‌شوند و بازهٔ هر روز به‌صورت یک نوار رنگی روی این مقیاس مشترک کشیده
 * می‌شود؛ این‌طوری می‌توان روزهای گرم و سرد را با یک نگاه مقایسه کرد.
 */
export default function DailyForecast({ days }: { days: DailyItem[] }) {
  // کمینه و بیشینهٔ کل هفته برای ساخت مقیاس مشترک نوارها
  const weekMin = Math.min(...days.map((d) => d.min));
  const weekMax = Math.max(...days.map((d) => d.max));
  // جلوگیری از تقسیم بر صفر در حالتی که همهٔ دماها یکسان باشند
  const span = Math.max(weekMax - weekMin, 1);

  return (
    <section
      aria-label="پیش‌بینی هفت‌روزه"
      className="glass animate-fade-in rounded-3xl p-5"
    >
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <CalendarDays className="size-5 text-white/80" aria-hidden />
        پیش‌بینی ۷ روز آینده
      </h2>

      <ul className="mt-3 divide-y divide-white/10">
        {days.map((day, index) => {
          // موقعیت شروع و طول نوار، به درصد از کل مقیاس هفته
          const start = ((day.min - weekMin) / span) * 100;
          const width = Math.max(((day.max - day.min) / span) * 100, 4);
          const chance = day.precipitationChance ?? 0;

          return (
            <li
              key={day.date}
              className="grid grid-cols-[5.5rem_2rem_1fr] items-center gap-3 py-3"
            >
              {/* نام روز و تاریخ */}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {index === 0 ? "امروز" : formatWeekday(day.date)}
                </p>
                <p className="text-xs text-white/60">{formatShortDate(day.date)}</p>
              </div>

              {/* آیکون و احتمال بارش (فقط اگر ۲۰٪ یا بیشتر باشد) */}
              <div
                className="flex flex-col items-center"
                title={getWeatherInfo(day.weatherCode).label}
              >
                <WeatherIcon code={day.weatherCode} className="size-7" />
                {/* آیکون قطره را حذف کردیم چون در اندازهٔ کوچک شبیه رقم «۵» دیده می‌شد */}
                {chance >= 20 && (
                  <span
                    className="mt-0.5 text-[10px] font-medium text-sky-200"
                    title="احتمال بارش"
                  >
                    {toFaNumber(chance)}٪
                  </span>
                )}
              </div>

              {/* کمینه، نوار بازهٔ دما و بیشینه */}
              <div className="flex items-center gap-2.5 text-sm">
                <span dir="ltr" className="w-8 text-white/65">
                  {formatTemp(day.min)}
                </span>
                <div className="relative h-1.5 flex-1 rounded-full bg-white/15">
                  {/*
                    از insetInlineStart استفاده شده تا در حالت راست‌به‌چپ،
                    دماهای کمتر سمت راست و دماهای بیشتر سمت چپ قرار گیرند؛
                    یعنی ترتیب نوار با ترتیب خواندن «کمینه ← بیشینه» یکی است.
                  */}
                  <div
                    className="absolute inset-y-0 rounded-full bg-gradient-to-l from-sky-300 via-amber-200 to-orange-400"
                    style={{ insetInlineStart: `${start}%`, width: `${width}%` }}
                  />
                </div>
                <span dir="ltr" className="w-8 text-left font-semibold">
                  {formatTemp(day.max)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
