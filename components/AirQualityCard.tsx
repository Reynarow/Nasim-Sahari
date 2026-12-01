import { Activity } from "lucide-react";
import {
  describeAirQuality,
  toFaNumber,
  type AirQualityData,
} from "@/lib/weather";

/**
 * کارت شاخص کیفیت هوا (آلودگی هوا).
 * ------------------------------------------------------------
 * عدد شاخص استاندارد US AQI، برچسب وضعیت، نوار طیف رنگی و مقدار ذرات معلق
 * (PM2.5 و PM10) را نمایش می‌دهد.
 */
export default function AirQualityCard({
  airQuality,
}: {
  airQuality: AirQualityData;
}) {
  const { label, badgeClass } = describeAirQuality(airQuality.aqi);
  // موقعیت نشانگر روی نوار (سقف بصری ۳۰۰ در نظر گرفته شده تا مقادیر رایج خواناتر باشند)
  const percent = Math.min(100, Math.max(2, (airQuality.aqi / 300) * 100));

  return (
    <section
      aria-label="شاخص کیفیت هوا"
      className="glass animate-fade-in rounded-3xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white/80">
          <Activity className="size-4" aria-hidden />
          <h2>کیفیت هوا (AQI)</h2>
        </div>

        <span
          className={`rounded-full border px-3 py-1 text-xs font-medium ${badgeClass}`}
        >
          {label}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <p className="text-3xl font-semibold">
          {toFaNumber(airQuality.aqi)}
          <span className="ms-1.5 text-xs font-normal text-white/65">
            شاخص استاندارد
          </span>
        </p>

        {(airQuality.pm25 !== null || airQuality.pm10 !== null) && (
          <div className="flex flex-wrap gap-3 text-xs text-white/75">
            {airQuality.pm25 !== null && (
              <span className="rounded-xl bg-white/10 px-2.5 py-1">
                <span dir="ltr" className="font-medium text-white">
                  PM2.5:
                </span>{" "}
                {toFaNumber(airQuality.pm25)} <span dir="ltr">µg/m³</span>
              </span>
            )}
            {airQuality.pm10 !== null && (
              <span className="rounded-xl bg-white/10 px-2.5 py-1">
                <span dir="ltr" className="font-medium text-white">
                  PM10:
                </span>{" "}
                {toFaNumber(airQuality.pm10)} <span dir="ltr">µg/m³</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* نوار طیف کیفیت هوا از پاک (سبز) تا خطرناک (بنفش/قرمز) */}
      <div className="mt-4">
        <div
          dir="ltr"
          className="relative h-2 w-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 via-50% to-rose-500"
        >
          <span
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-white shadow"
            style={{ left: `${percent}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-white/55">
          <span>پاک</span>
          <span>قابل قبول</span>
          <span>ناسالم</span>
          <span>خطرناک</span>
        </div>
      </div>
    </section>
  );
}
