"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  MapPin,
  Share2,
  Star,
  Thermometer,
} from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import {
  formatFullDate,
  formatHour,
  formatTemp,
  getWeatherInfo,
  toFaNumber,
  type AirQualityData,
  type City,
  type CurrentWeather as CurrentWeatherData,
  type DailyItem,
} from "@/lib/weather";

interface CurrentWeatherProps {
  city: City;
  current: CurrentWeatherData;
  /** پیش‌بینی امروز؛ برای نمایش بیشینه و کمینهٔ دمای امروز */
  today?: DailyItem;
  /** شاخص کیفیت هوا (برای درج در متن اشتراک‌گذاری) */
  airQuality?: AirQualityData | null;
  /** آیا این شهر در فهرست شهرهای محبوب پین شده است؟ */
  isPinned?: boolean;
  /** آیا امکان پین کردن شهر جدید وجود دارد؟ (سقف ۵ شهر) */
  canPin?: boolean;
  /** جابه‌جایی وضعیت پین این شهر */
  onTogglePin?: () => void;
}

/**
 * کارت اصلی (Hero) وضعیت فعلی هوا.
 * ------------------------------------------------------------
 * شامل: نام شهر و منطقه، تاریخ شمسی و ساعت محلی، دمای فعلی با فونت بزرگ،
 * دمای احساس‌شده، برچسب وضعیت هوا با آیکون و بیشینه/کمینهٔ امروز.
 */
export default function CurrentWeather({
  city,
  current,
  today,
  airQuality,
  isPinned = false,
  canPin = true,
  onTogglePin,
}: CurrentWeatherProps) {
  const [copied, setCopied] = useState(false);
  const { label } = getWeatherInfo(current.weatherCode);
  const location = [city.region, city.country].filter(Boolean).join("، ");

  /** اشتراک‌گذاری وضعیت آب‌وهوا با Web Share API یا کپی در کلیپ‌بورد */
  async function handleShare() {
    const lines = [
      `🌤️ آب‌وهوای ${city.name}: ${formatTemp(current.temperature)} (${label})`,
      today
        ? `بیشینه: ${formatTemp(today.max)} · کمینه: ${formatTemp(today.min)}`
        : null,
      `رطوبت: ${toFaNumber(current.humidity)}٪ · باد: ${toFaNumber(current.windSpeed)} کیلومتر/ساعت`,
      airQuality ? `کیفیت هوا (AQI): ${toFaNumber(airQuality.aqi)}` : null,
      `نسیم سحری`,
    ].filter(Boolean);
    const text = lines.join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `آب‌وهوای ${city.name} | نسیم سحری`,
          text,
          url: window.location.href,
        });
        return;
      } catch (err) {
        // اگر کاربر خودش پنجرهٔ اشتراک‌گذاری را بسته، کاری نمی‌کنیم
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }

    // پشتیبان برای مرورگرهای دسکتاپ: کپی متن در کلیپ‌بورد
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // اگر دسترسی کلیپ‌بورد نبود نادیده می‌گیریم
    }
  }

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
      <header className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            <MapPin className="size-6 shrink-0 text-white/80" aria-hidden />
            <span className="truncate">{city.name}</span>
          </h1>
          <p className="mt-1.5 text-sm text-white/70">
            {location && <span>{location} · </span>}
            {/* تاریخ شمسی و ساعت محلی خود شهر (نه ساعت دستگاه کاربر) */}
            {formatFullDate(current.time)} · ساعت {formatHour(current.time)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            title={copied ? "کپی شد!" : "اشتراک‌گذاری وضعیت هوا"}
            aria-label="اشتراک‌گذاری وضعیت هوا"
            className="rounded-full border border-white/20 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            {copied ? (
              <Check className="size-5 text-emerald-300" aria-hidden />
            ) : (
              <Share2 className="size-5" aria-hidden />
            )}
          </button>

          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              disabled={!isPinned && !canPin}
              title={
                isPinned
                  ? "حذف از شهرهای محبوب"
                  : canPin
                    ? "افزودن به شهرهای محبوب"
                    : "حداکثر ۵ شهر محبوب می‌توانید ذخیره کنید"
              }
              aria-label={
                isPinned ? "حذف از شهرهای محبوب" : "افزودن به شهرهای محبوب"
              }
              aria-pressed={isPinned}
              className={`rounded-full border p-2 transition focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 ${
                isPinned
                  ? "border-amber-300/50 bg-amber-300/20 text-amber-200 hover:bg-amber-300/30"
                  : "border-white/20 bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
              }`}
            >
              <Star
                className={`size-5 ${isPinned ? "fill-amber-200" : ""}`}
                aria-hidden
              />
            </button>
          )}
        </div>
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
