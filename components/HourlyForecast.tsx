import { Clock } from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import { formatHour, formatTemp, getWeatherInfo, type HourlyItem } from "@/lib/weather";

/**
 * پیش‌بینی ساعتی (۲۴ ساعت آینده).
 * ------------------------------------------------------------
 * یک نوار افقی قابل اسکرول که برای هر ساعت، زمان، آیکون وضعیت و دما را
 * نشان می‌دهد. نکات پیاده‌سازی:
 *   • چون صفحه راست‌به‌چپ است، اسکرول افقی هم خودبه‌خود از راست شروع می‌شود.
 *   • snap-x باعث می‌شود اسکرول روی هر خانه «بچسبد» و حرکت نرم‌تر به نظر برسد.
 *   • نوار اسکرول مخفی شده ولی اسکرول با لمس، چرخ ماوس (Shift) و صفحه‌کلید
 *     همچنان کار می‌کند (tabIndex برای دسترسی با صفحه‌کلید).
 *   • ماسک گرادیانی لبه‌ها نشان می‌دهد که محتوای بیشتری برای اسکرول هست.
 */
export default function HourlyForecast({ hours }: { hours: HourlyItem[] }) {
  return (
    <section
      aria-label="پیش‌بینی ساعتی"
      className="glass animate-fade-in rounded-3xl p-5"
    >
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Clock className="size-5 text-white/80" aria-hidden />
        پیش‌بینی ۲۴ ساعت آینده
      </h2>

      <div
        tabIndex={0}
        data-no-swipe
        className="no-scrollbar -mx-1 mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth px-1 pb-1 focus-visible:outline-2 focus-visible:outline-white/50 [mask-image:linear-gradient(to_left,black_calc(100%_-_32px),transparent)]"
      >
        {hours.map((hour, index) => {
          const isNow = index === 0;
          return (
            <div
              key={hour.time}
              className={`flex w-[4.5rem] shrink-0 snap-start flex-col items-center gap-2.5 rounded-2xl px-2 py-3.5 transition ${
                // خانهٔ «اکنون» برجسته‌تر نمایش داده می‌شود
                isNow ? "bg-white/25 ring-1 ring-white/40" : "bg-white/[0.07] hover:bg-white/15"
              }`}
              title={getWeatherInfo(hour.weatherCode).label}
            >
              <span className={`text-xs ${isNow ? "font-bold" : "text-white/75"}`}>
                {isNow ? "اکنون" : formatHour(hour.time)}
              </span>
              <WeatherIcon code={hour.weatherCode} isDay={hour.isDay} className="size-7" />
              <span dir="ltr" className="text-base font-semibold">
                {formatTemp(hour.temperature)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
