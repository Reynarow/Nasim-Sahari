import { ArrowDown, ArrowUp, MapPin, Thermometer } from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import {
  formatFullDate,
  formatHour,
  formatTemp,
  getWeatherInfo,
  type City,
  type CurrentWeather as CurrentWeatherData,
  type DailyItem,
} from "@/lib/weather";

interface CurrentWeatherProps {
  city: City;
  current: CurrentWeatherData;
  /** پیش‌بینی امروز؛ برای نمایش بیشینه و کمینهٔ دمای امروز */
  today?: DailyItem;
}

/**
 * کارت اصلی (Hero) وضعیت فعلی هوا.
 * ------------------------------------------------------------
 * شامل: نام شهر و منطقه، تاریخ شمسی و ساعت محلی، دمای فعلی با فونت بزرگ،
 * دمای احساس‌شده، برچسب وضعیت هوا با آیکون و بیشینه/کمینهٔ امروز.
 */
export default function CurrentWeather({ city, current, today }: CurrentWeatherProps) {
  const { label } = getWeatherInfo(current.weatherCode);
  const location = [city.region, city.country].filter(Boolean).join("، ");

  return (
    <section
      aria-label="وضعیت فعلی هوا"
      className="glass relative animate-fade-in overflow-hidden rounded-3xl p-6 sm:p-8"
    >
      {/* هالهٔ نورانی پشت آیکون برای عمق بیشتر */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 -left-10 size-64 rounded-full bg-white/10 blur-3xl"
      />

      {/* ---------- سربرگ کارت: نام شهر، منطقه و زمان ---------- */}
      <header className="relative">
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <MapPin className="size-6 shrink-0 text-white/80" aria-hidden />
          <span className="truncate">{city.name}</span>
        </h1>
        <p className="mt-1.5 text-sm text-white/70">
          {location && <span>{location} · </span>}
          {/* تاریخ شمسی و ساعت محلی خود شهر (نه ساعت دستگاه کاربر) */}
          {formatFullDate(current.time)} · ساعت {formatHour(current.time)}
        </p>
      </header>

      {/* ---------- دمای اصلی و آیکون ---------- */}
      <div className="relative mt-6 flex items-center justify-between gap-4">
        <div>
          {/*
            جهت این عدد را ltr می‌کنیم تا علامت منفی (برای دماهای زیر صفر)
            در سمت درست عدد قرار گیرد.
          */}
          <p
            dir="ltr"
            className="text-right text-7xl font-extralight leading-none tracking-tight sm:text-8xl"
          >
            {formatTemp(current.temperature)}
          </p>
          <p className="mt-4 text-xl font-medium">{label}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75">
            <Thermometer className="size-4" aria-hidden />
            دمای احساس‌شده:{" "}
            <span dir="ltr">{formatTemp(current.feelsLike)}</span>
          </p>
        </div>

        <WeatherIcon
          code={current.weatherCode}
          isDay={current.isDay}
          className="size-28 shrink-0 sm:size-36"
          strokeWidth={1.25}
        />
      </div>

      {/* ---------- بیشینه و کمینهٔ دمای امروز ---------- */}
      {today && (
        <div className="relative mt-6 flex flex-wrap gap-2.5 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5">
            <ArrowUp className="size-4 text-rose-200" aria-hidden />
            بیشینه: <span dir="ltr">{formatTemp(today.max)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5">
            <ArrowDown className="size-4 text-sky-200" aria-hidden />
            کمینه: <span dir="ltr">{formatTemp(today.min)}</span>
          </span>
        </div>
      )}
    </section>
  );
}
