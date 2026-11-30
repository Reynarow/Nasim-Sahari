import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { getWeatherInfo, type WeatherCategory } from "@/lib/weather";

/**
 * نگاشت هر دستهٔ وضعیت هوا به آیکون روز، آیکون شب و رنگ آیکون.
 * برای دسته‌هایی که بین روز و شب فرقی ندارند، هر دو آیکون یکسان‌اند.
 */
const ICONS: Record<
  WeatherCategory,
  { day: LucideIcon; night: LucideIcon; color: string; nightColor?: string }
> = {
  clear: { day: Sun, night: Moon, color: "text-amber-300", nightColor: "text-indigo-100" },
  "partly-cloudy": { day: CloudSun, night: CloudMoon, color: "text-amber-200", nightColor: "text-indigo-100" },
  cloudy: { day: Cloud, night: Cloud, color: "text-slate-100" },
  fog: { day: CloudFog, night: CloudFog, color: "text-slate-200" },
  drizzle: { day: CloudDrizzle, night: CloudDrizzle, color: "text-sky-200" },
  rain: { day: CloudRain, night: CloudRain, color: "text-sky-300" },
  snow: { day: CloudSnow, night: CloudSnow, color: "text-white" },
  storm: { day: CloudLightning, night: CloudLightning, color: "text-yellow-200" },
};

interface WeatherIconProps {
  /** کد WMO وضعیت هوا */
  code: number;
  /** آیا روز است؟ (برای انتخاب خورشید یا ماه) — پیش‌فرض: روز */
  isDay?: boolean;
  /** کلاس‌های اضافه، مثلاً برای اندازه */
  className?: string;
  /** ضخامت خطوط آیکون */
  strokeWidth?: number;
}

/**
 * آیکون وضعیت هوا.
 * بر اساس کد WMO و روز/شب بودن، آیکون و رنگ مناسب را از lucide-react انتخاب
 * می‌کند. متن جایگزین (aria-label) هم برچسب فارسی وضعیت هواست تا برای
 * صفحه‌خوان‌ها قابل‌فهم باشد.
 */
export default function WeatherIcon({
  code,
  isDay = true,
  className = "size-8",
  strokeWidth = 1.75,
}: WeatherIconProps) {
  const { label, category } = getWeatherInfo(code);
  const config = ICONS[category];
  const Icon = isDay ? config.day : config.night;
  const color = !isDay && config.nightColor ? config.nightColor : config.color;

  return (
    <Icon
      className={`${color} drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)] ${className}`}
      strokeWidth={strokeWidth}
      role="img"
      aria-label={label}
    />
  );
}
