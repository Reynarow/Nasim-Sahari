"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Droplets,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import {
  describeUv,
  formatHour,
  formatShortDate,
  formatTemp,
  formatWeekday,
  getWeatherInfo,
  toFaDecimal,
  toFaNumber,
  type DailyItem,
} from "@/lib/weather";

/**
 * پیش‌بینی هفت‌روزه با جزئیات بازشونده (Accordion).
 * ------------------------------------------------------------
 * برای هر روز: نام روز هفته (روز اول «امروز»)، تاریخ شمسی، آیکون وضعیت،
 * احتمال بارش و بازهٔ دمای کمینه تا بیشینه. با کلیک روی هر روز، جزئیات
 * تکمیلی آن روز (طلوع و غروب، حداکثر سرعت باد، میزان بارش و شاخص UV) باز می‌شود.
 */
export default function DailyForecast({ days }: { days: DailyItem[] }) {
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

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
          const isOpen = expandedDate === day.date;

          return (
            <li key={day.date} className="py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpandedDate(isOpen ? null : day.date)}
                className="-mx-2.5 grid w-[calc(100%+1.25rem)] grid-cols-[5.5rem_2rem_1fr_auto] items-center gap-3 rounded-2xl px-2.5 py-2.5 text-right transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-white/50"
              >
                {/* نام روز و تاریخ */}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {index === 0 ? "امروز" : formatWeekday(day.date)}
                  </p>
                  <p className="text-xs text-white/60">
                    {formatShortDate(day.date)}
                  </p>
                </div>

                {/* آیکون و احتمال بارش (فقط اگر ۲۰٪ یا بیشتر باشد) */}
                <div
                  className="flex flex-col items-center"
                  title={getWeatherInfo(day.weatherCode).label}
                >
                  <WeatherIcon code={day.weatherCode} className="size-7" />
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
                <div className="flex items-center gap-2 text-sm">
                  <span dir="ltr" className="w-7 text-white/65">
                    {formatTemp(day.min)}
                  </span>
                  <div className="relative h-1.5 flex-1 rounded-full bg-white/15">
                    <div
                      className="absolute inset-y-0 rounded-full bg-gradient-to-l from-sky-300 via-amber-200 to-orange-400"
                      style={{ insetInlineStart: `${start}%`, width: `${width}%` }}
                    />
                  </div>
                  <span dir="ltr" className="w-7 text-left font-semibold">
                    {formatTemp(day.max)}
                  </span>
                </div>

                <ChevronDown
                  className={`size-4 shrink-0 text-white/55 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-white" : ""
                  }`}
                  aria-hidden
                />
              </button>

              {/* جزئیات بازشوندهٔ همان روز */}
              {isOpen && (
                <div className="mb-2 mt-1 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.07] p-3 text-xs text-white/85 animate-fade-in">
                  {day.sunrise && (
                    <div className="flex items-center gap-2">
                      <Sunrise className="size-4 shrink-0 text-amber-200" aria-hidden />
                      <span>
                        طلوع: <strong className="font-medium text-white">{formatHour(day.sunrise)}</strong>
                      </span>
                    </div>
                  )}

                  {day.sunset && (
                    <div className="flex items-center gap-2">
                      <Sunset className="size-4 shrink-0 text-orange-200" aria-hidden />
                      <span>
                        غروب: <strong className="font-medium text-white">{formatHour(day.sunset)}</strong>
                      </span>
                    </div>
                  )}

                  {day.windSpeedMax !== null && day.windSpeedMax !== undefined && (
                    <div className="flex items-center gap-2">
                      <Wind className="size-4 shrink-0 text-cyan-200" aria-hidden />
                      <span>
                        باد تا{" "}
                        <strong className="font-medium text-white">
                          {toFaNumber(day.windSpeedMax)}
                        </strong>{" "}
                        کیلومتر/ساعت
                      </span>
                    </div>
                  )}

                  {day.precipitationSum !== null && day.precipitationSum !== undefined && (
                    <div className="flex items-center gap-2">
                      <Droplets className="size-4 shrink-0 text-sky-200" aria-hidden />
                      <span>
                        بارش:{" "}
                        <strong className="font-medium text-white">
                          {toFaDecimal(day.precipitationSum)}
                        </strong>{" "}
                        میلی‌متر
                      </span>
                    </div>
                  )}

                  {day.uvIndexMax !== null && day.uvIndexMax !== undefined && (
                    <div className="col-span-2 flex items-center gap-2">
                      <Sun className="size-4 shrink-0 text-yellow-200" aria-hidden />
                      <span>
                        شاخص UV:{" "}
                        <strong className="font-medium text-white">
                          {toFaNumber(day.uvIndexMax)}
                        </strong>{" "}
                        ({describeUv(day.uvIndexMax)})
                      </span>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
