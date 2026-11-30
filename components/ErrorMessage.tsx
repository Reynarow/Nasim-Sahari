import { MapPinOff, RefreshCw, SearchX, WifiOff, TriangleAlert } from "lucide-react";
import type { WeatherError } from "@/lib/weather";

interface ErrorMessageProps {
  /** متن خطا به فارسی */
  message: string;
  /** نوع خطا؛ برای انتخاب آیکون مناسب */
  kind?: WeatherError["kind"];
  /** اگر تعریف شود، دکمهٔ «تلاش دوباره» نمایش داده می‌شود */
  onRetry?: () => void;
}

/** آیکون متناسب با هر نوع خطا. */
const ICONS = {
  network: WifiOff,
  "not-found": SearchX,
  location: MapPinOff,
  server: TriangleAlert,
} as const;

/**
 * کارت نمایش خطا.
 * پیام فارسی و قابل‌فهم را همراه با آیکون مرتبط و در صورت امکان دکمهٔ
 * تلاش دوباره نشان می‌دهد. role="alert" باعث می‌شود صفحه‌خوان‌ها خطا را
 * بلافاصله اعلام کنند.
 */
export default function ErrorMessage({
  message,
  kind = "server",
  onRetry,
}: ErrorMessageProps) {
  const Icon = ICONS[kind];

  return (
    <div
      role="alert"
      className="glass mx-auto flex max-w-lg animate-fade-in flex-col items-center gap-4 rounded-3xl p-8 text-center"
    >
      <div className="rounded-full bg-white/15 p-4">
        <Icon className="size-8 text-rose-200" strokeWidth={1.75} />
      </div>
      <p className="text-base leading-8 text-white/90">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-white/20 px-5 py-2.5 text-sm font-medium transition hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white"
        >
          <RefreshCw className="size-4" />
          تلاش دوباره
        </button>
      )}
    </div>
  );
}
