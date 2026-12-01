/**
 * ============================================================================
 *  weather.ts — لایهٔ ارتباط با API و توابع کمکی برنامهٔ هواشناسی «نسیم سحری»
 * ============================================================================
 *
 *  این فایل تنها جایی است که برنامه با سرویس‌های بیرونی صحبت می‌کند.
 *  کامپوننت‌ها هیچ‌وقت مستقیماً fetch نمی‌زنند؛ بلکه توابع این فایل را صدا
 *  می‌زنند. این کار باعث می‌شود:
 *    ۱. منطق شبکه و قالب داده‌ها در یک نقطه متمرکز باشد.
 *    ۲. کامپوننت‌ها فقط با داده‌های «تمیز» و تایپ‌شده کار کنند.
 *    ۳. تغییر سرویس در آینده فقط به ویرایش همین فایل نیاز داشته باشد.
 *
 *  سرویس‌های استفاده‌شده (همگی رایگان و بدون نیاز به کلید API):
 *    • Open-Meteo Geocoding API  → جست‌وجوی شهر (فارسی و انگلیسی)
 *    • Open-Meteo Forecast API   → وضعیت فعلی، پیش‌بینی ساعتی و روزانه
 *    • BigDataCloud (سمت کاربر)  → فقط برای یافتن نام شهر از روی مختصات
 *      در دکمهٔ «موقعیت فعلی»؛ چون Open-Meteo جست‌وجوی معکوس ندارد.
 *      اگر این سرویس در دسترس نباشد، برنامه بدون آن هم کار می‌کند.
 * ============================================================================
 */

/* -------------------------------------------------------------------------- */
/*                                  آدرس‌ها                                   */
/* -------------------------------------------------------------------------- */

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const REVERSE_GEOCODING_URL =
  "https://api.bigdatacloud.net/data/reverse-geocode-client";

/* -------------------------------------------------------------------------- */
/*                                   تایپ‌ها                                   */
/* -------------------------------------------------------------------------- */

/** یک مکان (شهر) که کاربر می‌تواند آب‌وهوای آن را ببیند. */
export interface City {
  /** شناسهٔ یکتا؛ برای کلید لیست‌ها در React استفاده می‌شود. */
  id: string;
  /** نام شهر (در صورت وجود، به فارسی). */
  name: string;
  /** استان یا ایالت؛ ممکن است وجود نداشته باشد. */
  region?: string;
  /** نام کشور. */
  country?: string;
  latitude: number;
  longitude: number;
}

/** وضعیت لحظه‌ای هوا. */
export interface CurrentWeather {
  /** زمان محلی اندازه‌گیری، مثلاً "2026-11-30T19:30" */
  time: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  pressure: number;
  uvIndex: number;
  weatherCode: number;
  isDay: boolean;
}

/** یک ساعت از پیش‌بینی ساعتی. */
export interface HourlyItem {
  time: string;
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  /** احتمال بارش در آن ساعت (درصد) */
  precipitationProbability?: number | null;
}

/** یک روز از پیش‌بینی هفت‌روزه. */
export interface DailyItem {
  /** تاریخ به قالب "YYYY-MM-DD" (به وقت محلی خود شهر) */
  date: string;
  min: number;
  max: number;
  weatherCode: number;
  /** بیشترین احتمال بارش در طول روز (درصد) */
  precipitationChance: number | null;
  /** زمان طلوع آفتاب (ISO به وقت محلی شهر) */
  sunrise?: string;
  /** زمان غروب آفتاب (ISO به وقت محلی شهر) */
  sunset?: string;
  /** حداکثر سرعت باد در طول روز (کیلومتر/ساعت) */
  windSpeedMax?: number | null;
  /** مجموع بارش در طول روز (میلی‌متر) */
  precipitationSum?: number | null;
  /** بیشینهٔ شاخص UV در طول روز */
  uvIndexMax?: number | null;
}

/** اطلاعات شاخص کیفیت هوا (آلودگی هوا). */
export interface AirQualityData {
  /** شاخص کیفیت هوا بر اساس استاندارد US AQI (۰ تا ۵۰۰) */
  aqi: number;
  /** ذرات معلق ریزتر از ۲.۵ میکرون (میکروگرم بر متر مکعب) */
  pm25: number | null;
  /** ذرات معلق ریزتر از ۱۰ میکرون (میکروگرم بر متر مکعب) */
  pm10: number | null;
}

/** بستهٔ کامل داده‌ای که صفحه برای نمایش لازم دارد. */
export interface WeatherData {
  current: CurrentWeather;
  hourly: HourlyItem[];
  daily: DailyItem[];
  /** منطقهٔ زمانی شهر، مثل "Asia/Tehran" */
  timezone: string;
  /** شاخص کیفیت هوا؛ اگر سرویس در دسترس نباشد null برمی‌گردد */
  airQuality: AirQualityData | null;
}

/**
 * خطای اختصاصی برنامه.
 * پیام آن همیشه فارسی و قابل نمایش مستقیم به کاربر است، و `kind` نوع خطا را
 * مشخص می‌کند تا رابط کاربری بتواند آیکون یا رفتار مناسب را انتخاب کند.
 */
export class WeatherError extends Error {
  constructor(
    message: string,
    public kind: "network" | "not-found" | "server" | "location" = "server",
  ) {
    super(message);
    this.name = "WeatherError";
  }
}

/* -------------------------------------------------------------------------- */
/*                               شهر پیش‌فرض                                  */
/* -------------------------------------------------------------------------- */

/** تهران؛ شهری که هنگام اولین بارگذاری صفحه نمایش داده می‌شود. */
export const DEFAULT_CITY: City = {
  id: "112931",
  name: "تهران",
  region: "استان تهران",
  country: "ایران",
  latitude: 35.6892,
  longitude: 51.389,
};

/* -------------------------------------------------------------------------- */
/*                          تابع کمکی درخواست شبکه                            */
/* -------------------------------------------------------------------------- */

/**
 * یک fetch امن که خطاهای رایج را به پیام‌های فارسی تبدیل می‌کند.
 *
 * - اگر اینترنت قطع باشد، fetch یک TypeError پرتاب می‌کند → خطای «شبکه».
 * - اگر سرور کد وضعیت ناموفق برگرداند → خطای «سرور».
 * - اگر درخواست با AbortController لغو شود، همان خطای لغو را دوباره پرتاب
 *   می‌کنیم تا کامپوننت بتواند بی‌صدا از آن عبور کند.
 */
async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    // لغو عمدی درخواست، خطای واقعی نیست
    if (isAbortError(error)) throw error;
    throw new WeatherError(
      "اتصال به اینترنت برقرار نیست یا سرور پاسخ نمی‌دهد. لطفاً اتصال خود را بررسی کنید و دوباره تلاش کنید.",
      "network",
    );
  }

  if (!response.ok) {
    throw new WeatherError(
      "سرویس هواشناسی در حال حاضر پاسخگو نیست. لطفاً چند لحظهٔ دیگر دوباره تلاش کنید.",
      "server",
    );
  }

  return (await response.json()) as T;
}

/** بررسی می‌کند که آیا خطا ناشی از لغو درخواست (AbortController) است یا نه. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * حذف نویسه‌های نامرئی جهت‌دهی (مثل LRM و RLM) که گاهی در نام‌های برگشتی
 * از API وجود دارند و باعث به‌هم‌ریختگی چینش متن راست‌به‌چپ می‌شوند.
 */
function cleanText(text?: string): string | undefined {
  const cleaned = text?.replace(/[‎‏‪-‮]/g, "").trim();
  return cleaned || undefined;
}

/* -------------------------------------------------------------------------- */
/*                               جست‌وجوی شهر                                 */
/* -------------------------------------------------------------------------- */

/** شکل خام پاسخ Geocoding API (فقط فیلدهایی که لازم داریم). */
interface GeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
  }>;
}

/**
 * جست‌وجوی شهر با نام فارسی یا انگلیسی.
 *
 * پارامتر `language=fa` باعث می‌شود حتی اگر کاربر «Tehran» تایپ کند، نام
 * شهر، استان و کشور در نتایج به فارسی برگردانده شود (در صورت وجود ترجمه).
 *
 * @param query  متن واردشده توسط کاربر
 * @param signal سیگنال لغو؛ برای لغو درخواست‌های قدیمی هنگام تایپ سریع
 * @returns آرایه‌ای از شهرها؛ اگر چیزی پیدا نشود آرایهٔ خالی برمی‌گردد.
 */
export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<City[]> {
  const trimmed = query.trim();
  // API برای عبارت‌های کمتر از ۲ حرف نتیجهٔ معناداری نمی‌دهد
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: "8",
    language: "fa",
    format: "json",
  });

  const data = await fetchJson<GeocodingResponse>(
    `${GEOCODING_URL}?${params}`,
    signal,
  );

  return (data.results ?? []).map((r) => ({
    id: String(r.id),
    name: cleanText(r.name) ?? r.name,
    region: cleanText(r.admin1),
    country: cleanText(r.country),
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

/* -------------------------------------------------------------------------- */
/*                       یافتن نام شهر از روی مختصات                          */
/* -------------------------------------------------------------------------- */

/**
 * با گرفتن مختصات جغرافیایی، نام شهر را پیدا می‌کند (جست‌وجوی معکوس).
 *
 * این تابع «بهترین تلاش» است: اگر به هر دلیلی شکست بخورد، خطا پرتاب
 * نمی‌کند و یک نام عمومی («موقعیت فعلی شما») برمی‌گرداند، چون نمایش
 * آب‌وهوا مهم‌تر از نام دقیق مکان است.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<City> {
  const fallback: City = {
    id: `geo-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
    name: "موقعیت فعلی شما",
    latitude,
    longitude,
  };

  try {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      localityLanguage: "fa",
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let data: {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    try {
      data = await fetchJson(`${REVERSE_GEOCODING_URL}?${params}`, controller.signal);
    } finally {
      clearTimeout(timer);
    }

    const name = cleanText(data.city) || cleanText(data.locality);
    if (!name) return fallback;

    return {
      ...fallback,
      name,
      region: cleanText(data.principalSubdivision),
      country: cleanText(data.countryName),
    };
  } catch {
    return fallback;
  }
}

/**
 * وضعیت مجوز دسترسی به موقعیت مکانی، بدون اینکه پنجرهٔ درخواست مجوز باز شود.
 *   • granted     → کاربر قبلاً اجازه داده؛ موقعیت بی‌صدا گرفته می‌شود
 *   • prompt      → هنوز تصمیمی گرفته نشده؛ با درخواست موقعیت، مرورگر سؤال می‌پرسد
 *   • denied      → کاربر قبلاً رد کرده؛ دوباره تلاش نمی‌کنیم
 *   • unsupported → مرورگر اصلاً Geolocation ندارد
 * اگر مرورگر Permissions API نداشته باشد (مثل سافاری‌های قدیمی)، «prompt»
 * در نظر گرفته می‌شود.
 */
export async function getLocationPermission(): Promise<
  "granted" | "prompt" | "denied" | "unsupported"
> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return "unsupported";
  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    return status.state;
  } catch {
    return "prompt";
  }
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * موقعیت فعلی کاربر را از طریق Geolocation API مرورگر می‌گیرد.
 * ابتدا با دقت معمولی و سریع تلاش می‌کند و در صورت نبود موقعیت شبکه‌ای یا
 * اتمام زمان، یک بار با دقت بالا (GPS) امتحان می‌کند.
 * خطاهای مرورگر به پیام‌های فارسی قابل‌فهم تبدیل می‌شوند.
 */
export async function getBrowserLocation(): Promise<{
  latitude: number;
  longitude: number;
}> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new WeatherError(
      "مرورگر شما از تشخیص موقعیت مکانی پشتیبانی نمی‌کند.",
      "location",
    );
  }

  if (typeof window !== "undefined" && !window.isSecureContext) {
    throw new WeatherError(
      "تشخیص موقعیت مکانی فقط در اتصال امن (HTTPS) فعال است.",
      "location",
    );
  }

  try {
    const position = await requestPosition({
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 300000,
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch (err) {
    const geoErr = err as GeolocationPositionError;
    // اگر مشکل از رد دسترسی نباشد (مثلاً نبود موقعیت شبکه یا تایم‌اوت)، با GPS دقیق‌تر تلاش می‌کنیم
    if (
      geoErr &&
      (geoErr.code === geoErr.POSITION_UNAVAILABLE || geoErr.code === geoErr.TIMEOUT)
    ) {
      try {
        const position = await requestPosition({
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
        return {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      } catch (retryErr) {
        return mapGeolocationError(retryErr as GeolocationPositionError);
      }
    }
    return mapGeolocationError(geoErr);
  }
}

function mapGeolocationError(error: GeolocationPositionError): never {
  // نگاشت کدهای خطای استاندارد Geolocation به پیام فارسی
  const messages: Record<number, string> = {
    1: "اجازهٔ دسترسی به موقعیت مکانی داده نشد. لطفاً از تنظیمات مرورگر یا گوشی دسترسی را فعال کنید.",
    2: "موقعیت مکانی شما در حال حاضر قابل تشخیص نیست. لطفاً روشن بودن GPS گوشی را بررسی کنید.",
    3: "زمان تشخیص موقعیت مکانی به پایان رسید. لطفاً دوباره تلاش کنید.",
  };
  throw new WeatherError(
    messages[error?.code] ?? "خطا در دریافت موقعیت مکانی.",
    "location",
  );
}

/* -------------------------------------------------------------------------- */
/*                           دریافت اطلاعات هواشناسی                          */
/* -------------------------------------------------------------------------- */

/** شکل خام پاسخ Forecast API. */
interface ForecastResponse {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    pressure_msl: number;
    uv_index: number | null;
    weather_code: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    is_day: number[];
    precipitation_probability?: (number | null)[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
    precipitation_probability_max: (number | null)[];
    sunrise?: string[];
    sunset?: string[];
    wind_speed_10m_max?: (number | null)[];
    precipitation_sum?: (number | null)[];
    uv_index_max?: (number | null)[];
  };
}

/** شکل خام پاسخ Air Quality API. */
interface AirQualityResponse {
  current?: {
    us_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
  };
}

/**
 * دریافت شاخص کیفیت هوا (AQI و ذرات معلق) به صورت هم‌زمان و بدون مسدود کردن برنامه.
 * اگر این سرویس به هر دلیل در دسترس نباشد، null برمی‌گرداند تا نمایش آب‌وهوا متوقف نشود.
 */
async function fetchAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<AirQualityData | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: ["us_aqi", "pm2_5", "pm10"].join(","),
    });
    const data = await fetchJson<AirQualityResponse>(
      `${AIR_QUALITY_URL}?${params}`,
      signal,
    );
    const aqi = data.current?.us_aqi;
    if (typeof aqi !== "number") return null;
    return {
      aqi,
      pm25: typeof data.current?.pm2_5 === "number" ? data.current.pm2_5 : null,
      pm10: typeof data.current?.pm10 === "number" ? data.current.pm10 : null,
    };
  } catch (err) {
    if (isAbortError(err)) throw err;
    return null;
  }
}

/**
 * دریافت کامل اطلاعات آب‌وهوای یک مکان: وضعیت فعلی، ۲۴ ساعت آینده، ۷ روز و کیفیت هوا.
 *
 * نکتهٔ مهم: پارامتر `timezone=auto` باعث می‌شود همهٔ زمان‌ها به وقت محلی
 * خود شهر برگردند (نه وقت مرورگر کاربر). به همین دلیل در تمام برنامه زمان‌ها
 * را به‌صورت رشته پردازش می‌کنیم و آن‌ها را به منطقهٔ زمانی مرورگر تبدیل
 * نمی‌کنیم.
 */
export async function fetchWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "wind_speed_10m",
      "pressure_msl",
      "uv_index",
      "weather_code",
      "is_day",
    ].join(","),
    hourly: [
      "temperature_2m",
      "weather_code",
      "is_day",
      "precipitation_probability",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "sunrise",
      "sunset",
      "wind_speed_10m_max",
      "precipitation_sum",
      "uv_index_max",
    ].join(","),
    timezone: "auto",
    forecast_days: "7",
    wind_speed_unit: "kmh",
  });

  const [data, airQuality] = await Promise.all([
    fetchJson<ForecastResponse>(`${FORECAST_URL}?${params}`, signal),
    fetchAirQuality(latitude, longitude, signal),
  ]);

  const c = data.current;
  const current: CurrentWeather = {
    time: c.time,
    temperature: c.temperature_2m,
    feelsLike: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    windSpeed: c.wind_speed_10m,
    pressure: c.pressure_msl,
    uvIndex: c.uv_index ?? 0,
    weatherCode: c.weather_code,
    isDay: c.is_day === 1,
  };

  // --- پیش‌بینی ساعتی: از ساعت جاری شروع می‌کنیم و ۲۴ ساعت جلو می‌رویم ---
  // زمان فعلی مثلاً "2026-11-30T19:30" است؛ با حذف دقیقه به "2026-11-30T19"
  // می‌رسیم و اولین ساعتی را پیدا می‌کنیم که از آن کوچک‌تر نباشد.
  // (مقایسهٔ رشته‌ای در قالب ISO درست کار می‌کند.)
  const currentHour = c.time.slice(0, 13);
  let startIndex = data.hourly.time.findIndex(
    (t) => t.slice(0, 13) >= currentHour,
  );
  if (startIndex === -1) startIndex = 0;

  const hourly: HourlyItem[] = data.hourly.time
    .slice(startIndex, startIndex + 24)
    .map((time, i) => ({
      time,
      temperature: data.hourly.temperature_2m[startIndex + i],
      weatherCode: data.hourly.weather_code[startIndex + i],
      isDay: data.hourly.is_day[startIndex + i] === 1,
      precipitationProbability:
        data.hourly.precipitation_probability?.[startIndex + i] ?? null,
    }));

  // --- پیش‌بینی روزانه ---
  const daily: DailyItem[] = data.daily.time.map((date, i) => ({
    date,
    min: data.daily.temperature_2m_min[i],
    max: data.daily.temperature_2m_max[i],
    weatherCode: data.daily.weather_code[i],
    precipitationChance: data.daily.precipitation_probability_max[i] ?? null,
    sunrise: data.daily.sunrise?.[i],
    sunset: data.daily.sunset?.[i],
    windSpeedMax: data.daily.wind_speed_10m_max?.[i] ?? null,
    precipitationSum: data.daily.precipitation_sum?.[i] ?? null,
    uvIndexMax: data.daily.uv_index_max?.[i] ?? null,
  }));

  return { current, hourly, daily, timezone: data.timezone, airQuality };
}

/** پیش‌نمایش کوتاه آب‌وهوای یک شهر برای نمایش در نوار شهرهای محبوب. */
export interface CityPreview {
  temperature: number;
  weatherCode: number;
  isDay: boolean;
}

/**
 * دریافت هم‌زمان پیش‌نمایش دما و وضعیت فعلی برای فهرستی از شهرهای محبوب.
 * Open-Meteo با دریافت مختصاتِ جداشده با ویرگول، همه را در یک درخواست برمی‌گرداند.
 */
export async function fetchCityPreviews(
  cities: City[],
  signal?: AbortSignal,
): Promise<Record<string, CityPreview>> {
  if (cities.length === 0) return {};

  try {
    const params = new URLSearchParams({
      latitude: cities.map((c) => c.latitude).join(","),
      longitude: cities.map((c) => c.longitude).join(","),
      current: ["temperature_2m", "weather_code", "is_day"].join(","),
    });

    type SinglePreview = {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
      };
    };

    const raw = await fetchJson<SinglePreview | SinglePreview[]>(
      `${FORECAST_URL}?${params}`,
      signal,
    );
    const list = Array.isArray(raw) ? raw : [raw];
    const result: Record<string, CityPreview> = {};

    cities.forEach((city, idx) => {
      const c = list[idx]?.current;
      if (
        c &&
        typeof c.temperature_2m === "number" &&
        typeof c.weather_code === "number"
      ) {
        result[city.id] = {
          temperature: c.temperature_2m,
          weatherCode: c.weather_code,
          isDay: c.is_day === 1,
        };
      }
    });

    return result;
  } catch (err) {
    if (isAbortError(err)) throw err;
    return {};
  }
}

/* -------------------------------------------------------------------------- */
/*                       ترجمهٔ کدهای وضعیت هوا (WMO)                         */
/* -------------------------------------------------------------------------- */

/**
 * دسته‌بندی کلی وضعیت هوا.
 * از این دسته‌ها برای انتخاب آیکون و رنگ پس‌زمینه استفاده می‌شود.
 */
export type WeatherCategory =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "storm";

/**
 * جدول ترجمهٔ کدهای استاندارد WMO به برچسب فارسی و دستهٔ کلی.
 * مرجع کدها: مستندات Open-Meteo (بخش WMO Weather interpretation codes)
 */
const WEATHER_CODES: Record<
  number,
  { label: string; category: WeatherCategory }
> = {
  0: { label: "صاف", category: "clear" },
  1: { label: "عمدتاً صاف", category: "clear" },
  2: { label: "نیمه‌ابری", category: "partly-cloudy" },
  3: { label: "ابری", category: "cloudy" },
  45: { label: "مه", category: "fog" },
  48: { label: "مه یخ‌زده", category: "fog" },
  51: { label: "نم‌نم باران سبک", category: "drizzle" },
  53: { label: "نم‌نم باران", category: "drizzle" },
  55: { label: "نم‌نم باران شدید", category: "drizzle" },
  56: { label: "نم‌نم باران یخ‌زده", category: "drizzle" },
  57: { label: "نم‌نم باران یخ‌زدهٔ شدید", category: "drizzle" },
  61: { label: "باران سبک", category: "rain" },
  63: { label: "بارانی", category: "rain" },
  65: { label: "باران شدید", category: "rain" },
  66: { label: "باران یخ‌زده", category: "rain" },
  67: { label: "باران یخ‌زدهٔ شدید", category: "rain" },
  71: { label: "برف سبک", category: "snow" },
  73: { label: "برفی", category: "snow" },
  75: { label: "برف سنگین", category: "snow" },
  77: { label: "دانه‌های برف", category: "snow" },
  80: { label: "رگبار سبک", category: "rain" },
  81: { label: "رگبار باران", category: "rain" },
  82: { label: "رگبار شدید", category: "rain" },
  85: { label: "رگبار برف", category: "snow" },
  86: { label: "رگبار برف شدید", category: "snow" },
  95: { label: "رعدوبرق", category: "storm" },
  96: { label: "رعدوبرق با تگرگ", category: "storm" },
  99: { label: "رعدوبرق با تگرگ شدید", category: "storm" },
};

/** اطلاعات یک کد وضعیت هوا؛ برای کدهای ناشناخته مقدار پیش‌فرض برمی‌گردد. */
export function getWeatherInfo(code: number) {
  return WEATHER_CODES[code] ?? { label: "نامشخص", category: "cloudy" as const };
}

/**
 * شدت بارش (باران یا برف) بر اساس کد WMO، به‌صورت عددی بین ۰ و ۱.
 * از این عدد در لایهٔ جلوه‌های پس‌زمینه برای تعیین تعداد، سرعت و
 * شفافیت قطره‌ها یا دانه‌های برف استفاده می‌شود؛ مثلاً «نم‌نم باران»
 * قطره‌های کم و کم‌رنگ دارد و «رگبار شدید» قطره‌های زیاد و سریع.
 * برای کدهای بدون بارش، صفر برمی‌گردد.
 */
const PRECIPITATION_INTENSITY: Record<number, number> = {
  // نم‌نم باران
  51: 0.25, 53: 0.35, 55: 0.5, 56: 0.35, 57: 0.5,
  // باران و باران یخ‌زده
  61: 0.45, 63: 0.7, 65: 1, 66: 0.5, 67: 0.9,
  // برف
  71: 0.4, 73: 0.7, 75: 1, 77: 0.35,
  // رگبار باران و برف
  80: 0.55, 81: 0.8, 82: 1, 85: 0.6, 86: 1,
  // رعدوبرق؛ همیشه با باران شدید همراه است
  95: 1, 96: 1, 99: 1,
};

export function getPrecipitationIntensity(code: number): number {
  return PRECIPITATION_INTENSITY[code] ?? 0;
}

/* -------------------------------------------------------------------------- */
/*                         قالب‌بندی اعداد و تاریخ‌ها                          */
/* -------------------------------------------------------------------------- */

/**
 * قالب‌بند اعداد فارسی (ارقام ۰ تا ۹ فارسی).
 * جداکنندهٔ هزارگان را غیرفعال می‌کنیم تا مثلاً فشار هوا به‌صورت «۱۰۲۲»
 * نمایش داده شود و نه «۱٬۰۲۲».
 */
const faNumber = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
  useGrouping: false,
});

/** تبدیل عدد به رقم فارسی، با گرد کردن به نزدیک‌ترین عدد صحیح. */
export function toFaNumber(value: number): string {
  // Math.round(-0.4) مقدار -0 می‌دهد؛ با `|| 0` آن را به صفر معمولی تبدیل می‌کنیم
  return faNumber.format(Math.round(value) || 0);
}

const faDecimal = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 1,
  useGrouping: false,
});

/** تبدیل عدد به رقم فارسی با حداکثر یک رقم اعشار (برای میزان بارش بر حسب میلی‌متر). */
export function toFaDecimal(value: number): string {
  return faDecimal.format(Math.abs(value) < 0.05 ? 0 : value);
}

/** نمایش دما همراه با علامت درجه، مثل «۲۳°». */
export function formatTemp(value: number): string {
  return `${toFaNumber(value)}°`;
}

/**
 * تبدیل رشتهٔ تاریخ "YYYY-MM-DD" به شیء Date در UTC.
 * چون تاریخ‌ها به وقت محلی شهر هستند، آن‌ها را در UTC می‌سازیم و هنگام
 * قالب‌بندی هم UTC را مشخص می‌کنیم تا منطقهٔ زمانی مرورگر کاربر باعث
 * جابه‌جا شدن روز نشود.
 */
function dateFromIso(isoDate: string): Date {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** نام روز هفته به فارسی، مثل «دوشنبه». */
export function formatWeekday(isoDate: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    timeZone: "UTC",
  }).format(dateFromIso(isoDate));
}

/** تاریخ کوتاه شمسی، مثل «۱۰ آذر». */
export function formatShortDate(isoDate: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(dateFromIso(isoDate));
}

/**
 * تاریخ کامل شمسی، مثل «دوشنبه ۹ آذر ۱۴۰۵».
 * خروجی مستقیم Intl در برخی مرورگرها ترتیب اجزا را به‌هم می‌ریزد و ویرگول
 * لاتین اضافه می‌کند (مثلاً «۱۴۰۵ آذر ۹, دوشنبه»)؛ پس اجزا را جداگانه
 * می‌گیریم و خودمان به ترتیب درست کنار هم می‌گذاریم.
 */
export function formatFullDate(isoDate: string): string {
  const parts = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(dateFromIso(isoDate));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")} ${get("year")}`;
}

/**
 * ساعت به قالب «۱۹:۰۰» از روی رشتهٔ ISO.
 * مستقیماً از خود رشته استخراج می‌شود تا ساعت محلی شهر حفظ شود.
 */
export function formatHour(isoDateTime: string): string {
  const hour = Number(isoDateTime.slice(11, 13));
  const minute = Number(isoDateTime.slice(14, 16));
  return `${toFaNumber(hour)}:${faNumber.format(minute).padStart(2, "۰")}`;
}

/* -------------------------------------------------------------------------- */
/*                      توضیحات متنی برای شاخص‌های هوا                        */
/* -------------------------------------------------------------------------- */

/** توضیح سطح شاخص UV بر اساس مقیاس استاندارد سازمان جهانی بهداشت. */
export function describeUv(uv: number): string {
  if (uv < 3) return "کم";
  if (uv < 6) return "متوسط";
  if (uv < 8) return "زیاد";
  if (uv < 11) return "خیلی زیاد";
  return "شدید";
}

/** توضیح میزان رطوبت نسبی. */
export function describeHumidity(humidity: number): string {
  if (humidity < 30) return "هوای خشک";
  if (humidity < 60) return "مطبوع";
  if (humidity < 80) return "مرطوب";
  return "بسیار مرطوب";
}

/** توضیح شدت باد بر اساس مقیاس ساده‌شدهٔ بوفورت (کیلومتر بر ساعت). */
export function describeWind(speed: number): string {
  if (speed < 2) return "آرام";
  if (speed < 12) return "نسیم ملایم";
  if (speed < 29) return "باد متوسط";
  if (speed < 50) return "باد شدید";
  return "طوفانی";
}

/** توضیح فشار هوا نسبت به فشار استاندارد سطح دریا (۱۰۱۳ هکتوپاسکال). */
export function describePressure(pressure: number): string {
  if (pressure < 1000) return "کم‌فشار";
  if (pressure > 1025) return "پرفشار";
  return "نرمال";
}

/**
 * قالب‌بندی زمان نسبی به فارسی (مثلاً «لحظاتی پیش»، «۲۵ دقیقه پیش»، «۳ ساعت پیش»).
 * برای نمایش زمان آخرین به‌روزرسانی داده‌های کش‌شده در حالت آفلاین.
 */
export function formatRelativeTime(timestamp: number): string {
  const diffMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (diffMinutes < 1) return "لحظاتی پیش";
  if (diffMinutes < 60) return `${toFaNumber(diffMinutes)} دقیقه پیش`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${toFaNumber(diffHours)} ساعت پیش`;
  const diffDays = Math.floor(diffHours / 24);
  return `${toFaNumber(diffDays)} روز پیش`;
}

/** دسته‌بندی شاخص کیفیت هوا (US AQI) همراه با برچسب فارسی و رنگ وضعیت. */
export function describeAirQuality(aqi: number): {
  label: string;
  badgeClass: string;
} {
  if (aqi <= 50) {
    return {
      label: "پاک",
      badgeClass: "bg-emerald-400/20 text-emerald-200 border-emerald-300/30",
    };
  }
  if (aqi <= 100) {
    return {
      label: "قابل قبول",
      badgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/30",
    };
  }
  if (aqi <= 150) {
    return {
      label: "ناسالم برای گروه‌های حساس",
      badgeClass: "bg-orange-400/20 text-orange-200 border-orange-300/30",
    };
  }
  if (aqi <= 200) {
    return {
      label: "ناسالم",
      badgeClass: "bg-rose-500/25 text-rose-200 border-rose-300/30",
    };
  }
  if (aqi <= 300) {
    return {
      label: "بسیار ناسالم",
      badgeClass: "bg-purple-500/25 text-purple-200 border-purple-300/30",
    };
  }
  return {
    label: "خطرناک",
    badgeClass: "bg-red-700/35 text-red-200 border-red-400/40",
  };
}

/* -------------------------------------------------------------------------- */
/*                       هشدارهای هوشمند و توصیه‌های روزمره                     */
/* -------------------------------------------------------------------------- */

export type SmartTipKind = "aqi" | "umbrella" | "sun" | "wind" | "temp" | "swing";

export interface SmartTip {
  id: string;
  kind: SmartTipKind;
  level: "warning" | "info";
  message: string;
}

/**
 * تولید فهرست هشدارها و توصیه‌های هوشمند روزمره بر اساس داده‌های لحظه‌ای و پیش‌بینی.
 * اگر هیچ شرط خاصی برقرار نباشد، آرایهٔ خالی برمی‌گردد تا بنر الکی فضا اشغال نکند.
 */
export function getSmartTips(weather: WeatherData): SmartTip[] {
  const tips: SmartTip[] = [];
  const { current, hourly, daily, airQuality } = weather;

  // ۱) هشدار آلودگی هوا
  if (airQuality && airQuality.aqi > 150) {
    tips.push({
      id: "aqi-high",
      kind: "aqi",
      level: "warning",
      message: `کیفیت هوا ناسالم است (AQI: ${toFaNumber(airQuality.aqi)})؛ از فعالیت طولانی در فضای باز خودداری کنید.`,
    });
  } else if (airQuality && airQuality.aqi > 100) {
    tips.push({
      id: "aqi-sensitive",
      kind: "aqi",
      level: "warning",
      message: `کیفیت هوا برای گروه‌های حساس ناسالم است (AQI: ${toFaNumber(airQuality.aqi)}).`,
    });
  }

  // ۲) احتمال بارش در ساعت‌های آینده (یا بارش فعلی)
  const isRainNow = getPrecipitationIntensity(current.weatherCode) > 0;
  if (isRainNow) {
    tips.push({
      id: "rain-now",
      kind: "umbrella",
      level: "info",
      message: "هم‌اکنون بارش در جریان است؛ چتر و لباس مناسب فراموش نشود.",
    });
  } else {
    const nextRain = hourly.slice(1, 13).find(
      (h) =>
        getPrecipitationIntensity(h.weatherCode) > 0 ||
        (h.precipitationProbability ?? 0) >= 45,
    );
    if (nextRain) {
      const hourNum = Number(nextRain.time.slice(11, 13));
      tips.push({
        id: "rain-upcoming",
        kind: "umbrella",
        level: "info",
        message: `احتمال بارش از ساعت ${toFaNumber(hourNum)}؛ چتر فراموش نشود.`,
      });
    }
  }

  // ۳) شاخص UV بالا در طول روز
  if (current.isDay && current.uvIndex >= 6) {
    tips.push({
      id: "uv-high",
      kind: "sun",
      level: "warning",
      message: "شاخص UV بالاست؛ استفاده از ضدآفتاب و عینک آفتابی توصیه می‌شود.",
    });
  }

  // ۴) وزش باد شدید
  if (current.windSpeed >= 35) {
    tips.push({
      id: "wind-strong",
      kind: "wind",
      level: "warning",
      message: `وزش باد شدید (${toFaNumber(current.windSpeed)} کیلومتر/ساعت)؛ هنگام تردد احتیاط کنید.`,
    });
  }

  // ۵) دمای بسیار سرد یا بسیار گرم
  if (current.temperature <= 2) {
    tips.push({
      id: "temp-cold",
      kind: "temp",
      level: "warning",
      message: "هوا بسیار سرد و نزدیک به یخبندان است؛ لباس گرم بپوشید.",
    });
  } else if (current.temperature >= 37) {
    tips.push({
      id: "temp-hot",
      kind: "temp",
      level: "warning",
      message: "گرمای شدید هوا؛ نوشیدن آب کافی و ماندن در سایه را فراموش نکنید.",
    });
  }

  // ۶) اختلاف دمای شدید شب و روز
  const today = daily[0];
  if (today) {
    const diff = Math.round(today.max - today.min);
    if (diff >= 10) {
      tips.push({
        id: "temp-swing",
        kind: "swing",
        level: "info",
        message: `اختلاف دمای شدید شب و روز (${toFaNumber(diff)} درجه)؛ لباس چندلایه همراه داشته باشید.`,
      });
    }
  }

  return tips;
}
