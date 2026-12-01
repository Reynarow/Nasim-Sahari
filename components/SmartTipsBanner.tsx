"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ChevronLeft,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import { type SmartTip, type SmartTipKind } from "@/lib/weather";

const TIP_ICONS: Record<SmartTipKind, { icon: LucideIcon; color: string }> = {
  aqi: { icon: Activity, color: "text-orange-200" },
  umbrella: { icon: Umbrella, color: "text-sky-200" },
  sun: { icon: Sun, color: "text-amber-200" },
  wind: { icon: Wind, color: "text-cyan-200" },
  temp: { icon: Thermometer, color: "text-rose-200" },
  swing: { icon: Thermometer, color: "text-amber-200" },
};

/**
 * بنر کوچک هشدارها و توصیه‌های هوشمند روزمره در بالای صفحه.
 * اگر چند توصیه هم‌زمان وجود داشته باشد، به‌صورت خودکار (یا با کلیک کاربر)
 * بین آن‌ها جابه‌جا می‌شود و قابلیت بستن دارد.
 */
export default function SmartTipsBanner({ tips }: { tips: SmartTip[] }) {
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // با تغییر فهرست توصیه‌ها (مثلاً انتخاب شهر جدید)، بنر دوباره نمایش داده می‌شود
  const tipsKey = tips.map((t) => t.id).join("|");
  useEffect(() => {
    setIndex(0);
    setDismissed(false);
  }, [tipsKey]);

  // چرخش خودکار بین توصیه‌ها در صورت وجود بیش از یک مورد
  useEffect(() => {
    if (tips.length <= 1 || dismissed) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % tips.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [tips.length, dismissed]);

  if (dismissed || tips.length === 0) return null;

  const currentTip = tips[index % tips.length];
  const { icon: Icon, color } = TIP_ICONS[currentTip.kind];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`glass flex animate-fade-in items-center gap-3 rounded-2xl px-4 py-2.5 text-xs leading-6 sm:text-sm ${
        currentTip.level === "warning" ? "border-amber-300/35" : ""
      }`}
    >
      <Icon className={`size-4 shrink-0 ${color}`} aria-hidden />

      <p className="min-w-0 flex-1 font-medium text-white/95">
        {currentTip.message}
      </p>

      {tips.length > 1 && (
        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % tips.length)}
          title="توصیهٔ بعدی"
          aria-label="توصیهٔ بعدی"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/80 transition hover:bg-white/20"
        >
          <span>
            {index + 1}/{tips.length}
          </span>
          <ChevronLeft className="size-3.5" aria-hidden />
        </button>
      )}

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="بستن توصیه"
        className="shrink-0 rounded-full p-1 text-white/70 transition hover:bg-white/15 hover:text-white"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
