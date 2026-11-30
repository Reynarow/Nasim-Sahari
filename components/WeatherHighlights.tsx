import { Droplets, Gauge, Sun, Wind, type LucideIcon } from "lucide-react";
import {
  describeHumidity,
  describePressure,
  describeUv,
  describeWind,
  toFaNumber,
  type CurrentWeather,
} from "@/lib/weather";

interface HighlightCardProps {
  icon: LucideIcon;
  /** عنوان شاخص، مثل «رطوبت» */
  title: string;
  /** مقدار عددی (از قبل به رقم فارسی تبدیل شده) */
  value: string;
  /** واحد اندازه‌گیری، مثل «٪» یا «کیلومتر/ساعت» */
  unit: string;
  /** توضیح کوتاه، مثل «مطبوع» */
  description: string;
  /** درصد پرشدگی نوار پیشرفت (۰ تا ۱۰۰)؛ اختیاری */
  progress?: number;
}

/**
 * کارت یک شاخص هواشناسی.
 * کامپوننتی کوچک و قابل‌استفادهٔ مجدد که برای هر چهار شاخص به کار می‌رود.
 */
function HighlightCard({
  icon: Icon,
  title,
  value,
  unit,
  description,
  progress,
}: HighlightCardProps) {
  return (
    <div className="glass flex flex-col rounded-2xl p-4 transition hover:bg-white/[0.16]">
      <div className="flex items-center gap-2 text-sm text-white/75">
        <Icon className="size-4" aria-hidden />
        {title}
      </div>
      <p className="mt-3 text-3xl font-semibold">
        {value}
        <span className="ms-1 text-sm font-normal text-white/70">{unit}</span>
      </p>
      <p className="mt-1 text-xs text-white/70">{description}</p>

      {/* نوار پیشرفت کوچک برای نمایش تصویری مقدار */}
      {progress !== undefined && (
        <div className="mt-auto pt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white/80 transition-[width] duration-700"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * شبکهٔ شاخص‌های مهم هوا.
 * ------------------------------------------------------------
 * چهار کارت: رطوبت، سرعت باد، شاخص UV و فشار هوا.
 * در موبایل دو ستون و در صفحه‌های بزرگ‌تر چهار ستون نمایش داده می‌شود.
 */
export default function WeatherHighlights({ current }: { current: CurrentWeather }) {
  return (
    <section
      aria-label="شاخص‌های هوا"
      className="grid animate-fade-in grid-cols-2 gap-4 sm:grid-cols-4"
    >
      <HighlightCard
        icon={Droplets}
        title="رطوبت"
        value={toFaNumber(current.humidity)}
        unit="٪"
        description={describeHumidity(current.humidity)}
        progress={current.humidity}
      />
      <HighlightCard
        icon={Wind}
        title="سرعت باد"
        value={toFaNumber(current.windSpeed)}
        unit="کیلومتر/ساعت"
        description={describeWind(current.windSpeed)}
        // ۶۰ کیلومتر بر ساعت را سقف نوار در نظر می‌گیریم
        progress={(current.windSpeed / 60) * 100}
      />
      <HighlightCard
        icon={Sun}
        title="شاخص UV"
        value={toFaNumber(current.uvIndex)}
        unit="از ۱۱"
        description={describeUv(current.uvIndex)}
        progress={(current.uvIndex / 11) * 100}
      />
      <HighlightCard
        icon={Gauge}
        title="فشار هوا"
        value={toFaNumber(current.pressure)}
        unit="هکتوپاسکال"
        description={describePressure(current.pressure)}
      />
    </section>
  );
}
