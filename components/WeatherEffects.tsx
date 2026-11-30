"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import ParticleCanvas, { type ParticleMode } from "./effects/ParticleCanvas";
import Lightning from "./effects/Lightning";
import { getPrecipitationIntensity, getWeatherInfo } from "@/lib/weather";

/**
 * ============================================================================
 *  WeatherEffects — لایهٔ جلوه‌های متحرک آب‌وهوایی
 * ============================================================================
 *
 *  یک لایهٔ تمام‌صفحهٔ ثابت (fixed) که بین گرادیان پس‌زمینه و کارت‌های
 *  شیشه‌ای قرار می‌گیرد و جلوهٔ متناسب با وضعیت فعلی هوا را نمایش می‌دهد:
 *
 *    وضعیت               جلوه‌ها
 *    ─────────────────   ───────────────────────────────────────────────
 *    صاف - روز           هالهٔ خورشید + پرتوهای چرخان + ذرات نور معلق
 *    صاف - شب            ستاره‌های چشمک‌زن + نور ملایم ماه
 *    نیمه‌ابری           همان صاف (روز/شب) + چند ابر پراکنده
 *    ابری / مه‌آلود       لایه‌های متعدد ابر یا نوارهای مه در حال حرکت
 *    بارانی / نم‌نم       ابرهای تیره + قطره‌های مورب باران (Canvas)
 *    برفی                ابرهای روشن + دانه‌های برف با تاب افقی (Canvas)
 *    رعدوبرق             ابرهای تیره + باران شدید + فلش و خط صاعقه
 *
 *  نکات طراحی:
 *    • pointer-events-none: لایه هیچ کلیکی را از کارت‌ها نمی‌گیرد.
 *    • همهٔ انیمیشن‌های CSS فقط transform و opacity را تغییر می‌دهند
 *      (پردازش روی GPU، بدون محاسبهٔ دوبارهٔ چیدمان).
 *    • ذرات پرتعداد (باران، برف، ستاره) روی یک Canvas رسم می‌شوند.
 *    • اگر کاربر در سیستم‌عامل «کاهش حرکت» را فعال کرده باشد، جلوه‌ها
 *      ثابت نمایش داده می‌شوند و صاعقه حذف می‌شود.
 * ============================================================================
 */

/* -------------------------------------------------------------------------- */
/*                 تعیین جلوه‌های لازم بر اساس کد وضعیت هوا                     */
/* -------------------------------------------------------------------------- */

interface EffectConfig {
  sun: boolean;
  moon: boolean;
  /** ذرات Canvas؛ null یعنی بدون ذره */
  particles: { mode: ParticleMode; intensity: number } | null;
  /** ابرها؛ null یعنی بدون ابر */
  clouds: { count: number; tone: "light" | "dark" } | null;
  fog: boolean;
  lightning: boolean;
}

/**
 * نگاشت کد WMO و روز/شب به مجموعه‌ای از جلوه‌ها.
 * هر وضعیت می‌تواند ترکیبی از چند لایه باشد (مثلاً رعدوبرق = ابر + باران + صاعقه).
 */
function getEffectConfig(code: number, isDay: boolean): EffectConfig {
  const { category } = getWeatherInfo(code);
  const intensity = getPrecipitationIntensity(code);
  const base: EffectConfig = {
    sun: false,
    moon: false,
    particles: null,
    clouds: null,
    fog: false,
    lightning: false,
  };

  switch (category) {
    case "clear":
      return isDay
        ? { ...base, sun: true, particles: { mode: "dust", intensity: 1 } }
        : { ...base, moon: true, particles: { mode: "stars", intensity: 1 } };
    case "partly-cloudy":
      return isDay
        ? { ...base, sun: true, clouds: { count: 3, tone: "light" } }
        : { ...base, moon: true, particles: { mode: "stars", intensity: 0.6 }, clouds: { count: 3, tone: "light" } };
    case "cloudy":
      return { ...base, clouds: { count: 6, tone: "light" } };
    case "fog":
      return { ...base, fog: true, clouds: { count: 2, tone: "light" } };
    case "drizzle":
    case "rain":
      return {
        ...base,
        clouds: { count: 4, tone: "dark" },
        particles: { mode: "rain", intensity },
      };
    case "snow":
      return {
        ...base,
        clouds: { count: 4, tone: "light" },
        particles: { mode: "snow", intensity },
      };
    case "storm":
      return {
        ...base,
        clouds: { count: 6, tone: "dark" },
        particles: { mode: "rain", intensity: 1 },
        lightning: true,
      };
  }
}

/* -------------------------------------------------------------------------- */
/*                         هوک ترجیح «کاهش حرکت» کاربر                         */
/* -------------------------------------------------------------------------- */

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * آیا کاربر در تنظیمات سیستم‌عامل «کاهش حرکت» را فعال کرده است؟
 * با useSyncExternalStore به تغییرات این تنظیم هم واکنش نشان می‌دهد.
 */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(REDUCED_MOTION_QUERY);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

/* -------------------------------------------------------------------------- */
/*                            زیرکامپوننت‌های جلوه‌ها                          */
/* -------------------------------------------------------------------------- */

/** ساخت استایل انیمیشن؛ در حالت «کاهش حرکت» انیمیشن غیرفعال می‌شود. */
const animation = (value: string, still: boolean): CSSProperties =>
  still ? {} : { animation: value };

/**
 * هالهٔ خورشید در گوشهٔ بالای صفحه.
 * سه لایه: پرتوهای نوری چرخان (conic-gradient با ماسک دایره‌ای محو)،
 * هالهٔ گرم بزرگ که آرام «نفس می‌کشد» و هستهٔ درخشان مرکزی.
 */
function SunAura({ still }: { still: boolean }) {
  return (
    // مرکز خورشید تقریباً روی گوشهٔ صفحه قرار می‌گیرد تا هستهٔ درخشان آن پشت
    // کارت‌ها نیفتد و خوانایی متن را کم نکند
    <div className="absolute -top-[20rem] -left-[20rem] size-[44rem] sm:-top-[25rem] sm:-left-[25rem] sm:size-[56rem]">
      {/* پرتوها: نوارهای باریک نور به‌صورت شعاعی که بسیار کند می‌چرخند */}
      <div
        className="absolute inset-0 rounded-full opacity-70 will-change-transform"
        style={{
          background:
            "repeating-conic-gradient(from 0deg, rgb(255 251 235 / 0.16) 0deg 3deg, transparent 3deg 15deg)",
          maskImage: "radial-gradient(circle, black 8%, transparent 62%)",
          WebkitMaskImage: "radial-gradient(circle, black 8%, transparent 62%)",
          ...animation("spin-slow 140s linear infinite", still),
        }}
      />
      {/* هالهٔ گرم */}
      <div
        className="absolute inset-[18%] rounded-full will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgb(254 240 138 / 0.55), rgb(251 191 36 / 0.2) 38%, transparent 68%)",
          ...animation("glow-pulse 7s ease-in-out infinite alternate", still),
        }}
      />
      {/* هستهٔ خورشید */}
      <div
        className="absolute inset-[40%] rounded-full"
        style={{ background: "radial-gradient(circle, rgb(255 251 235 / 0.75), rgb(253 224 71 / 0.3) 55%, transparent 72%)" }}
      />
    </div>
  );
}

/** نور ملایم ماه: یک قرص کوچک با سایه‌روشن و هالهٔ مهتابی سرد اطراف آن. */
function MoonGlow({ still }: { still: boolean }) {
  return (
    <div className="absolute top-[7vh] left-[8vw]">
      {/* هالهٔ مهتاب */}
      <div
        className="absolute top-1/2 left-1/2 size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(circle, rgb(199 210 254 / 0.22), rgb(165 180 252 / 0.08) 40%, transparent 70%)" }}
      >
        <div
          className="size-full rounded-full"
          style={{
            background: "radial-gradient(circle, rgb(224 231 255 / 0.12), transparent 55%)",
            ...animation("glow-pulse 9s ease-in-out infinite alternate", still),
          }}
        />
      </div>
      {/* قرص ماه */}
      <div
        className="relative size-16 rounded-full opacity-90 sm:size-20"
        style={{
          background: "radial-gradient(circle at 35% 35%, #f8fafc, #e2e8f0 55%, #94a3b8)",
          boxShadow: "0 0 40px 8px rgb(224 231 255 / 0.3)",
        }}
      />
    </div>
  );
}

/**
 * مشخصات ثابت ابرها: موقعیت عمودی (٪ ارتفاع صفحه)، عرض (vw)، مدت یک عبور
 * کامل (ثانیه)، تأخیر منفی (تا ابرها از ابتدا وسط صفحه باشند نه بیرون آن)
 * و شفافیت نسبی. مقادیر ثابت‌اند تا با هر رندر جای ابرها عوض نشود.
 */
const CLOUD_SPECS = [
  { top: 2, width: 62, duration: 95, delay: 12, opacity: 1 },
  { top: 20, width: 46, duration: 130, delay: 75, opacity: 0.8 },
  { top: 9, width: 78, duration: 165, delay: 125, opacity: 0.75 },
  { top: 38, width: 54, duration: 115, delay: 40, opacity: 0.6 },
  { top: 56, width: 70, duration: 150, delay: 100, opacity: 0.5 },
  { top: 72, width: 50, duration: 110, delay: 25, opacity: 0.45 },
];

/**
 * لایه‌های ابر در حال حرکت.
 * هر ابر یک عنصر ساده است که پس‌زمینه‌اش از سه گرادیان دایره‌ای هم‌پوشان
 * ساخته شده (شکل پف‌دار و لبه‌های نرم) — بدون فیلتر blur که پرهزینه است.
 * ابرها با سرعت‌های متفاوت حرکت می‌کنند و حس عمق (پارالاکس) ایجاد می‌شود.
 */
function Clouds({ count, tone, still }: { count: number; tone: "light" | "dark"; still: boolean }) {
  // ابرهای روشن سفید و ابرهای بارانی خاکستری-آبی
  const rgb = tone === "light" ? "255 255 255" : "148 163 184";
  const strength = tone === "light" ? 0.22 : 0.3;

  return (
    <>
      {CLOUD_SPECS.slice(0, count).map((cloud, i) => {
        const a = (strength * cloud.opacity).toFixed(3);
        return (
          <div
            key={i}
            className="absolute left-0 aspect-[2.2/1] will-change-transform"
            style={{
              top: `${cloud.top}%`,
              width: `max(${cloud.width}vw, 20rem)`,
              background: [
                `radial-gradient(closest-side at 28% 62%, rgb(${rgb} / ${a}), transparent)`,
                `radial-gradient(closest-side at 55% 45%, rgb(${rgb} / ${a}), transparent)`,
                `radial-gradient(closest-side at 78% 64%, rgb(${rgb} / ${a}), transparent)`,
              ].join(","),
              // در حالت ثابت، ابرها در موقعیت‌های پراکنده قرار می‌گیرند
              transform: still ? `translateX(${(i * 37) % 80}vw)` : undefined,
              ...animation(`cloud-drift ${cloud.duration}s linear -${cloud.delay}s infinite`, still),
            }}
          />
        );
      })}
    </>
  );
}

/**
 * نوارهای مه.
 * چند نوار پهن و افقی در نیمهٔ پایینی صفحه که با سرعت‌های متفاوت آرام به
 * چپ و راست می‌روند؛ هم‌پوشانی آن‌ها حس مه غلیظ و متحرک را می‌سازد.
 */
function Fog({ still }: { still: boolean }) {
  const bands = [
    { top: 30, duration: 28, opacity: 0.18 },
    { top: 48, duration: 36, opacity: 0.24 },
    { top: 64, duration: 24, opacity: 0.28 },
    { top: 80, duration: 32, opacity: 0.32 },
  ];
  return (
    <>
      {bands.map((band, i) => (
        <div
          key={i}
          className="absolute -left-[30vw] h-[34vh] w-[160vw] will-change-transform"
          style={{
            top: `${band.top}%`,
            background: `radial-gradient(ellipse closest-side, rgb(226 232 240 / ${band.opacity}), transparent)`,
            // نوارهای زوج و فرد خلاف جهت هم شروع می‌کنند
            ...animation(
              `fog-sway ${band.duration}s ease-in-out ${i % 2 ? "-" + band.duration / 2 + "s" : "0s"} infinite alternate`,
              still,
            ),
          }}
        />
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                               کامپوننت اصلی                                */
/* -------------------------------------------------------------------------- */

interface WeatherEffectsProps {
  /** کد WMO وضعیت فعلی هوا */
  code: number;
  isDay: boolean;
}

export default function WeatherEffects({ code, isDay }: WeatherEffectsProps) {
  const still = usePrefersReducedMotion();
  const config = getEffectConfig(code, isDay);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/*
        با تغییر وضعیت هوا یا روز/شب، key عوض می‌شود؛ در نتیجه کل لایه از نو
        ساخته شده و با انیمیشن محو شدن ظاهر می‌شود (جابه‌جایی نرم جلوه‌ها).
      */}
      <div key={`${code}-${isDay}`} className="absolute inset-0 animate-bg-in">
        {config.sun && <SunAura still={still} />}
        {config.moon && <MoonGlow still={still} />}
        {config.clouds && <Clouds {...config.clouds} still={still} />}
        {config.fog && <Fog still={still} />}
        {config.particles && (
          <ParticleCanvas
            mode={config.particles.mode}
            intensity={config.particles.intensity}
            still={still}
          />
        )}
        {/* صاعقه برای کاربرانی که حرکت کمتر خواسته‌اند نمایش داده نمی‌شود (فلش‌های ناگهانی) */}
        {config.lightning && !still && <Lightning />}
      </div>
    </div>
  );
}
