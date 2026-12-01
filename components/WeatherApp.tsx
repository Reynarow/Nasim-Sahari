"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CloudSun, MapPinOff, WifiOff, X } from "lucide-react";
import SearchBar from "./SearchBar";
import CurrentWeather from "./CurrentWeather";
import WeatherHighlights from "./WeatherHighlights";
import HourlyForecast from "./HourlyForecast";
import DailyForecast from "./DailyForecast";
import WeatherSkeleton from "./WeatherSkeleton";
import ErrorMessage from "./ErrorMessage";
import WeatherBackground from "./WeatherBackground";
import InstallPrompt from "./InstallPrompt";
import WeatherEffects from "./WeatherEffects";
import {
  DEFAULT_CITY,
  fetchWeather,
  getBrowserLocation,
  getLocationPermission,
  isAbortError,
  reverseGeocode,
  WeatherError,
  type City,
  type WeatherData,
} from "@/lib/weather";

/** وضعیت کلی بارگذاری داده‌ها */
type Status = "loading" | "success" | "error";

/** کلید ذخیرهٔ آخرین شهر در localStorage برای بارگذاری فوری در مراجعات بعدی */
const LAST_CITY_KEY = "nasim-last-city";

function readSavedCity(): City | null {
  try {
    const raw = localStorage.getItem(LAST_CITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<City>;
    if (
      typeof parsed?.name === "string" &&
      typeof parsed?.latitude === "number" &&
      typeof parsed?.longitude === "number"
    ) {
      return parsed as City;
    }
  } catch {
    // خطای دسترسی یا JSON نامعتبر را نادیده می‌گیریم
  }
  return null;
}

function saveCity(city: City) {
  try {
    localStorage.setItem(LAST_CITY_KEY, JSON.stringify(city));
  } catch {
    // در حالت Private Browsing ممکن است localStorage در دسترس نباشد
  }
}

/** آدرس مخزن کد پروژه در گیت‌هاب (در پانویس نمایش داده می‌شود) */
const GITHUB_URL = "https://github.com/Reynarow/Nasim-Sahari";

/**
 * آیکون گیت‌هاب.
 * کتابخانهٔ lucide-react آیکون‌های برند را حذف کرده، پس لوگوی رسمی
 * گیت‌هاب را به‌صورت SVG ساده اینجا تعریف می‌کنیم.
 */
function GitHubIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/**
 * هوک وضعیت اتصال به اینترنت.
 * با useSyncExternalStore به رویدادهای online/offline مرورگر گوش می‌دهد و
 * با هر تغییر اتصال، کامپوننت را دوباره رندر می‌کند. در سمت سرور همیشه
 * «آنلاین» فرض می‌شود تا HTML اولیه با سرور یکسان باشد.
 */
function useOnlineStatus() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("online", onChange);
      window.addEventListener("offline", onChange);
      return () => {
        window.removeEventListener("online", onChange);
        window.removeEventListener("offline", onChange);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

/**
 * کامپوننت اصلی برنامه (مدیریت وضعیت).
 * ------------------------------------------------------------
 * این کامپوننت «مغز» برنامه است و وظایف زیر را دارد:
 *   • نگه‌داری شهر انتخاب‌شده و داده‌های هواشناسی آن
 *   • بارگذاری تهران به‌عنوان شهر پیش‌فرض هنگام باز شدن صفحه
 *   • مدیریت حالت‌های بارگذاری، موفقیت و خطا
 *   • هماهنگی بین نوار جست‌وجو، دکمهٔ موقعیت فعلی و بخش‌های نمایشی
 *
 * کامپوننت‌های نمایشی (CurrentWeather و …) هیچ وضعیتی ندارند و فقط
 * داده‌ای را که از اینجا می‌گیرند نمایش می‌دهند.
 */
export default function WeatherApp() {
  const [city, setCity] = useState<City>(DEFAULT_CITY);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<WeatherError | null>(null);
  /** آیا در حال تشخیص موقعیت مکانی کاربر هستیم؟ */
  const [locating, setLocating] = useState(false);
  /**
   * پیام خطای موقعیت مکانی.
   * جدا از خطای اصلی نگه داشته می‌شود، چون اگر دسترسی به موقعیت رد شود
   * نباید آب‌وهوای شهری که در حال نمایش است از صفحه پاک شود.
   */
  const [locationError, setLocationError] = useState<string | null>(null);
  /** آیا دستگاه به اینترنت وصل است؟ (برای نمایش پیام حالت آفلاین) */
  const online = useOnlineStatus();

  /**
   * کنترل‌کنندهٔ لغو درخواست فعلی.
   * اگر کاربر پیش از رسیدن پاسخ شهر قبلی، شهر دیگری انتخاب کند، درخواست
   * قبلی لغو می‌شود تا داده‌های قدیمی روی داده‌های جدید ننشینند.
   */
  const abortRef = useRef<AbortController | null>(null);

  /** دریافت آب‌وهوای یک شهر و به‌روزرسانی وضعیت‌ها. */
  const loadWeather = useCallback(async (target: City, background = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCity(target);
    if (!background) {
      setStatus("loading");
      setError(null);
    }

    try {
      const data = await fetchWeather(target.latitude, target.longitude, controller.signal);
      setWeather(data);
      setStatus("success");
      setError(null);
      saveCity(target);
    } catch (err) {
      if (isAbortError(err)) return; // درخواست جدیدتری جایگزین این یکی شده
      if (background) return; // در به‌روزرسانی پس‌زمینه، داده‌های قبلی را خراب نمی‌کنیم
      setError(
        err instanceof WeatherError
          ? err
          : new WeatherError("خطای ناشناخته‌ای رخ داد. لطفاً دوباره تلاش کنید."),
      );
      setStatus("error");
    }
  }, []);

  /**
   * آیا کاربر خودش شهری را از جست‌وجو انتخاب کرده است؟
   * اگر موقعیت‌یابی خودکارِ شروع برنامه دیر جواب بدهد (مثلاً کاربر دیر روی
   * «اجازه» بزند)، نباید شهری را که کاربر در این فاصله انتخاب کرده عوض کند.
   */
  const userPickedCityRef = useRef(false);
  /** شمارندهٔ درخواست‌های موقعیت‌یابی تا درخواست دستی همیشه بر درخواست خودکار اولویت داشته باشد */
  const locateSeqRef = useRef(0);

  /**
   * گرفتن موقعیت کاربر، یافتن نام شهر و دریافت آب‌وهوای آن.
   * @param silent در حالت خودکار (شروع برنامه) true است: خطاها نمایش داده
   *               نمی‌شوند و اگر کاربر خودش شهری انتخاب کرده باشد کاری نمی‌کند.
   * @returns آیا موقعیت با موفقیت گرفته شد؟
   */
  const locateUser = useCallback(
    async (silent: boolean): Promise<boolean> => {
      const seq = ++locateSeqRef.current;
      // فقط در حالت دستی دکمه را در وضعیت بارگذاری می‌گذاریم تا درخواست خودکار دکمهٔ دستی را قفل نکند
      if (!silent) {
        setLocating(true);
        setLocationError(null);
      }
      try {
        const { latitude, longitude } = await getBrowserLocation();
        if (seq !== locateSeqRef.current) return false;
        if (silent && userPickedCityRef.current) return false;
        const place = await reverseGeocode(latitude, longitude);
        if (seq !== locateSeqRef.current) return false;
        if (silent && userPickedCityRef.current) return false;
        await loadWeather(place, silent);
        return true;
      } catch (err) {
        if (seq !== locateSeqRef.current) return false;
        // در حالت خودکار، رد شدن مجوز خطا حساب نمی‌شود؛ همان تهران نمایش داده می‌شود
        if (!silent) {
          setLocationError(
            err instanceof WeatherError ? err.message : "خطا در دریافت موقعیت مکانی.",
          );
        }
        return false;
      } finally {
        if (!silent && seq === locateSeqRef.current) {
          setLocating(false);
        }
      }
    },
    [loadWeather],
  );

  /*
   * ---------- بارگذاری اولیه: نمایش فوری + به‌روزرسانی موقعیت در پس‌زمینه ----------
   * برای اینکه کاربر روی موبایل معطل GPS (که گاهی ۸ تا ۱۰ ثانیه طول می‌کشد) نماند،
   * بلافاصله آخرین شهر ذخیره‌شده (یا تهران) را بارگذاری می‌کنیم و هم‌زمان در
   * پس‌زمینه وضعیت مجوز و موقعیت مکانی را می‌گیریم.
   */
  useEffect(() => {
    // در حالت Strict Mode این افکت دو بار اجرا می‌شود؛ این پرچم اجرای اول را بی‌اثر می‌کند
    let cancelled = false;

    const initialCity = readSavedCity() ?? DEFAULT_CITY;
    loadWeather(initialCity);

    (async () => {
      const permission = await getLocationPermission();
      if (cancelled) return;

      if (permission === "granted" || permission === "prompt") {
        locateUser(true);
      }
    })();

    return () => {
      cancelled = true;
      // هنگام خروج از صفحه، درخواست نیمه‌کاره لغو می‌شود
      abortRef.current?.abort();
    };
  }, [loadWeather, locateUser]);

  /** کلیک روی دکمهٔ «موقعیت فعلی»: این بار خطاها به کاربر نمایش داده می‌شوند. */
  function handleLocate() {
    locateUser(false);
  }

  /** انتخاب شهر از نوار جست‌وجو. */
  function handleSelect(selected: City) {
    userPickedCityRef.current = true;
    setLocationError(null);
    loadWeather(selected);
  }

  return (
    <>
      {/* پس‌زمینه بر اساس آخرین داده‌ای که داریم تغییر رنگ می‌دهد */}
      {/*
        ترتیب لایه‌ها از پایین به بالا:
          ۱. WeatherBackground (‎-z-10): گرادیان رنگی پس‌زمینه
          ۲. WeatherEffects (z-0): جلوه‌های متحرک مثل باران، برف و ابر
          ۳. main (z-10): کارت‌های شیشه‌ای و محتوای برنامه
      */}
      <WeatherBackground
        code={weather?.current.weatherCode}
        isDay={weather?.current.isDay ?? true}
      />
      {weather && (
        <WeatherEffects code={weather.current.weatherCode} isDay={weather.current.isDay} />
      )}

      {/* safe-area-padding: فاصله از ناچ و لبه‌های گوشی در حالت نصب‌شده (globals.css) */}
      <main className="safe-area-padding relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-5">
        {/* ==================== سربرگ ==================== */}
        <header className="relative z-20 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* لوگو و دکمهٔ نصب؛ در موبایل دو سر یک ردیف، در دسکتاپ کنار هم */}
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="glass rounded-2xl p-2">
                <CloudSun className="size-6 text-amber-200" aria-hidden />
              </div>
              <span className="text-lg font-bold">نسیم سحری</span>
            </div>
            {/* فقط وقتی مرورگر اجازهٔ نصب بدهد نمایش داده می‌شود */}
            <InstallPrompt />
          </div>
          <div className="w-full sm:max-w-lg">
            <SearchBar onSelect={handleSelect} onLocate={handleLocate} locating={locating} />
          </div>
        </header>

        {/* پیام خطای موقعیت مکانی (قابل بستن) */}
        {locationError && (
          <div
            role="alert"
            className="glass flex animate-fade-in items-start gap-3 rounded-2xl border-rose-300/30 px-4 py-3 text-sm leading-7"
          >
            <MapPinOff className="mt-1 size-4 shrink-0 text-rose-200" aria-hidden />
            <p className="flex-1">{locationError}</p>
            <button
              type="button"
              onClick={() => setLocationError(null)}
              aria-label="بستن پیام"
              className="rounded-full p-1 transition hover:bg-white/15"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/*
          پیام حالت آفلاین: در این حالت سرویس‌ورکر آخرین اطلاعات ذخیره‌شده را
          برمی‌گرداند، پس به کاربر می‌گوییم داده‌ها ممکن است به‌روز نباشند.
        */}
        {!online && (
          <div
            role="status"
            className="glass flex animate-fade-in items-center gap-3 rounded-2xl px-4 py-3 text-sm leading-7"
          >
            <WifiOff className="size-4 shrink-0 text-amber-200" aria-hidden />
            <p>
              شما آفلاین هستید؛ آخرین اطلاعات ذخیره‌شده نمایش داده می‌شود و ممکن
              است به‌روز نباشد.
            </p>
          </div>
        )}

        {/* ==================== محتوای اصلی ==================== */}
        {status === "loading" && <WeatherSkeleton />}

        {status === "error" && error && (
          <div className="flex flex-1 items-center justify-center py-10">
            <ErrorMessage
              message={error.message}
              kind={error.kind}
              onRetry={() => loadWeather(city)}
            />
          </div>
        )}

        {status === "success" && weather && (
          <div className="grid gap-5 lg:grid-cols-3">
            {/* ستون اصلی (دوسوم عرض در دسکتاپ) */}
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
              <CurrentWeather city={city} current={weather.current} today={weather.daily[0]} />
              <WeatherHighlights current={weather.current} />
              <HourlyForecast hours={weather.hourly} />
            </div>
            {/* ستون کناری (یک‌سوم عرض در دسکتاپ؛ در موبایل زیر بقیه) */}
            <div className="min-w-0">
              <DailyForecast days={weather.daily} />
            </div>
          </div>
        )}

        {/* ==================== پانویس ==================== */}
        <footer className="mt-auto flex flex-col items-center gap-2 pt-4 text-center text-xs text-white/60">
          {/* معرفی سازندهٔ برنامه و لینک مخزن کد در گیت‌هاب */}
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-white/75">
            ساخته شده توسط{" "}
            <span dir="ltr" className="font-semibold text-white">
              Reza.J
            </span>
            <span aria-hidden className="text-white/30">
              ·
            </span>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition hover:bg-white/15 hover:text-white"
            >
              <GitHubIcon className="size-4" />
              گیت‌هاب
            </a>
          </p>
          {/* اعتبار منبع داده‌ها */}
          <p>
            داده‌های هواشناسی از{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-white/30 underline-offset-4 hover:text-white"
            >
              Open-Meteo
            </a>
          </p>
        </footer>
      </main>
    </>
  );
}
