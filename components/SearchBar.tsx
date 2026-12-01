"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, LocateFixed, MapPin, Search, X } from "lucide-react";
import {
  isAbortError,
  searchCities,
  WeatherError,
  type City,
} from "@/lib/weather";

interface SearchBarProps {
  /** وقتی کاربر یکی از شهرهای پیشنهادی را انتخاب کند صدا زده می‌شود */
  onSelect: (city: City) => void;
  /** وقتی کاربر روی دکمهٔ «موقعیت فعلی» کلیک کند صدا زده می‌شود */
  onLocate: () => void;
  /** آیا در حال تشخیص موقعیت مکانی هستیم؟ (برای نمایش حالت بارگذاری دکمه) */
  locating: boolean;
  /** رفرنس اختیاری برای فوکوس خودکار از طریق میانبرهای اپ */
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

/** مدت انتظار پس از آخرین کلید تایپ‌شده، پیش از ارسال درخواست (میلی‌ثانیه) */
const DEBOUNCE_MS = 350;

/**
 * نوار جست‌وجوی شهر با پیشنهاد خودکار.
 * ------------------------------------------------------------
 * ویژگی‌ها:
 *   • جست‌وجو به فارسی و انگلیسی (مثلاً «رشت» یا «Rasht»)
 *   • Debounce: تا کاربر تایپ را متوقف نکند، درخواستی ارسال نمی‌شود
 *   • لغو درخواست‌های قدیمی با AbortController تا نتایج قدیمی‌تر روی نتایج
 *     جدیدتر ننشینند (Race Condition)
 *   • پیمایش نتایج با صفحه‌کلید: ↑ ↓ برای حرکت، Enter برای انتخاب، Esc برای بستن
 *   • بسته شدن لیست با کلیک بیرون از آن
 *   • ساختار دسترس‌پذیر بر اساس الگوی Combobox در WAI-ARIA
 */
export default function SearchBar({
  onSelect,
  onLocate,
  locating,
  inputRef: externalInputRef,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  /** اندیس گزینه‌ای که با صفحه‌کلید انتخاب شده؛ -1 یعنی هیچ‌کدام */
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const inputRef = externalInputRef ?? internalInputRef;
  const listId = useId();

  const trimmed = query.trim();

  /* ---------- جست‌وجو با تأخیر (Debounce) و قابلیت لغو ---------- */
  useEffect(() => {
    // برای کمتر از ۲ حرف جست‌وجو نمی‌کنیم و نتایج قبلی را پاک می‌کنیم
    if (trimmed.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const cities = await searchCities(trimmed, controller.signal);
        setResults(cities);
        setError(
          cities.length === 0
            ? "شهری با این نام پیدا نشد. املای نام را بررسی کنید یا نام دیگری را امتحان کنید."
            : null,
        );
        setActiveIndex(-1);
      } catch (err) {
        // اگر درخواست لغو شده (چون کاربر دوباره تایپ کرده) کاری نمی‌کنیم
        if (isAbortError(err)) return;
        setResults([]);
        setError(
          err instanceof WeatherError
            ? err.message
            : "خطای ناشناخته‌ای در جست‌وجو رخ داد.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    // پاک‌سازی: با هر تغییر متن، تایمر قبلی متوقف و درخواست قبلی لغو می‌شود
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  /* ---------- بستن لیست پیشنهادها با کلیک در خارج از آن ---------- */
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /** انتخاب نهایی یک شهر: اطلاع به والد، پاک کردن فیلد و بستن لیست. */
  function selectCity(city: City) {
    onSelect(city);
    setQuery("");
    setResults([]);
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  }

  /** مدیریت کلیدهای صفحه‌کلید برای پیمایش در لیست پیشنهادها. */
  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      // اگر گزینه‌ای انتخاب نشده باشد، اولین نتیجه انتخاب می‌شود
      selectCity(results[activeIndex >= 0 ? activeIndex : 0]);
    }
  }

  // لیست فقط وقتی نمایش داده می‌شود که باز باشد و چیزی برای نشان دادن داشته باشد
  const showDropdown =
    open && trimmed.length >= 2 && (loading || results.length > 0 || !!error);

  return (
    <div className="flex items-center gap-3">
      {/* ---------- فیلد جست‌وجو و لیست پیشنهادها ---------- */}
      <div ref={containerRef} className="relative flex-1">
        <div className="glass flex items-center gap-3 rounded-2xl px-4 transition focus-within:bg-white/20 focus-within:ring-2 focus-within:ring-white/40">
          <Search className="size-5 shrink-0 text-white/70" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
            }
            aria-label="جست‌وجوی شهر"
            placeholder="جست‌وجوی شهر (مثلاً رشت)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full min-w-0 bg-transparent text-base text-white placeholder:text-white/55 focus:outline-none"
          />
          {/* نشانگر بارگذاری یا دکمهٔ پاک کردن متن */}
          {loading ? (
            <LoaderCircle
              className="size-5 shrink-0 animate-spin text-white/70"
              aria-label="در حال جست‌وجو"
            />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="پاک کردن متن جست‌وجو"
                className="rounded-full p-1 text-white/70 transition hover:bg-white/15 hover:text-white"
              >
                <X className="size-4" />
              </button>
            )
          )}
        </div>

        {/* لیست کشویی پیشنهادها */}
        {showDropdown && (
          <ul
            id={listId}
            role="listbox"
            aria-label="شهرهای پیشنهادی"
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 animate-fade-in overflow-y-auto rounded-2xl border border-white/20 bg-slate-900/80 p-1.5 shadow-2xl backdrop-blur-xl"
          >
            {/* حالت در حال جست‌وجو (فقط وقتی هنوز نتیجه‌ای نداریم) */}
            {loading && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-white/60">در حال جست‌وجو…</li>
            )}

            {/* پیام «پیدا نشد» یا خطای شبکه */}
            {!loading && error && (
              <li className="px-4 py-3 text-sm leading-7 text-rose-200">{error}</li>
            )}

            {results.map((city, index) => (
              <li
                key={city.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                // استفاده از onMouseDown به‌جای onClick تا قبل از blur شدن فیلد اجرا شود
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectCity(city);
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                  index === activeIndex ? "bg-white/15" : "hover:bg-white/10"
                }`}
              >
                <MapPin className="size-4 shrink-0 text-white/60" aria-hidden />
                <div className="min-w-0">
                  <div className="truncate font-medium">{city.name}</div>
                  {/* استان و کشور با جداکنندهٔ ویرگول فارسی */}
                  <div className="truncate text-xs text-white/60">
                    {[city.region, city.country].filter(Boolean).join("، ")}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ---------- دکمهٔ موقعیت فعلی ---------- */}
      <button
        type="button"
        onClick={onLocate}
        disabled={locating}
        title="موقعیت فعلی من"
        aria-label="نمایش آب‌وهوای موقعیت فعلی من"
        className="glass inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-medium transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-70"
      >
        {locating ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <LocateFixed className="size-5" />
        )}
        {/* متن دکمه در موبایل مخفی می‌شود تا فضای فیلد جست‌وجو کم نشود */}
        <span className="hidden sm:inline">موقعیت فعلی</span>
      </button>
    </div>
  );
}
