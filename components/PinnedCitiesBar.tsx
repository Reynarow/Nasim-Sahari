"use client";

import { Star, X } from "lucide-react";
import WeatherIcon from "./WeatherIcon";
import { formatTemp, type City, type CityPreview } from "@/lib/weather";

interface PinnedCitiesBarProps {
  cities: City[];
  currentCityId: string;
  previews: Record<string, CityPreview>;
  onSelect: (city: City) => void;
  onUnpin: (cityId: string) => void;
}

/**
 * نوار شهرهای محبوب (Pinned Cities).
 * ------------------------------------------------------------
 * به کاربر امکان می‌دهد بین شهرهای ذخیره‌شده سریع جابه‌جا شود و
 * پیش‌نمایش دمای لحظه‌ای هر شهر را ببیند.
 */
export default function PinnedCitiesBar({
  cities,
  currentCityId,
  previews,
  onSelect,
  onUnpin,
}: PinnedCitiesBarProps) {
  if (cities.length === 0) return null;

  return (
    <nav aria-label="شهرهای محبوب" className="flex items-center gap-2">
      <Star
        className="size-4 shrink-0 fill-amber-200 text-amber-200"
        aria-hidden
      />
      <div
        data-no-swipe
        className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto py-0.5"
      >
        {cities.map((c) => {
          const isActive = c.id === currentCityId;
          const preview = previews[c.id];
          return (
            <div
              key={c.id}
              className={`glass inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 ps-3 pe-1.5 text-xs transition sm:text-sm ${
                isActive
                  ? "border-white/45 bg-white/25 font-semibold text-white"
                  : "text-white/85 hover:bg-white/20"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(c)}
                className="inline-flex items-center gap-1.5 focus-visible:outline-none"
              >
                <span className="max-w-28 truncate">{c.name}</span>
                {preview && (
                  <>
                    <WeatherIcon
                      code={preview.weatherCode}
                      isDay={preview.isDay}
                      className="size-4 shrink-0"
                    />
                    <span dir="ltr" className="text-white/90">
                      {formatTemp(preview.temperature)}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onUnpin(c.id)}
                aria-label={`حذف ${c.name} از شهرهای محبوب`}
                title={`حذف ${c.name}`}
                className="rounded-full p-0.5 text-white/60 transition hover:bg-white/20 hover:text-white"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
