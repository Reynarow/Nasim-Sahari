/**
 * ============================================================================
 *  Service Worker برنامهٔ «نسیم سحری»
 * ============================================================================
 *
 *  سرویس‌ورکر یک اسکریپت است که مرورگر آن را جدا از صفحه و در پس‌زمینه اجرا
 *  می‌کند و می‌تواند همهٔ درخواست‌های شبکهٔ برنامه را رهگیری کند. ما از آن
 *  برای دو هدف استفاده می‌کنیم:
 *    ۱. بارگذاری سریع: فایل‌های ثابت (JS، CSS، فونت، آیکون) از کش خوانده
 *       می‌شوند و نیازی به دانلود دوباره ندارند.
 *    ۲. حالت آفلاین ساده: اگر اینترنت قطع باشد، پوستهٔ برنامه و آخرین
 *       اطلاعات هواشناسی دریافت‌شده از کش نمایش داده می‌شوند.
 *
 *  راهبردهای کش (Caching Strategies) بر اساس نوع درخواست:
 *    • ناوبری صفحه (HTML)       → اول شبکه، در صورت خطا کش، و در نهایت صفحهٔ آفلاین
 *    • فایل‌های /_next/static/   → اول کش (این فایل‌ها نام هش‌دار دارند و هرگز تغییر نمی‌کنند)
 *    • API پیش‌بینی Open-Meteo   → اول شبکه، در صورت خطا آخرین پاسخ ذخیره‌شده
 *    • سایر فایل‌های ثابت سایت   → نمایش از کش + به‌روزرسانی در پس‌زمینه
 *    • بقیه (مثل جست‌وجوی شهر)   → دست‌نخورده؛ مستقیم از شبکه
 *
 *  نکته: با هر تغییر مهم در این فایل، عدد VERSION را افزایش دهید تا کش‌های
 *  قدیمی هنگام فعال شدن نسخهٔ جدید پاک شوند.
 * ============================================================================
 */

const VERSION = "v2";

/** کش پوستهٔ برنامه و فایل‌های ثابت */
const STATIC_CACHE = `weather-static-${VERSION}`;
/** کش پاسخ‌های API هواشناسی (برای نمایش آفلاین) */
const API_CACHE = `weather-api-${VERSION}`;

/** حداکثر تعداد پاسخ API که نگه می‌داریم تا حجم کش بی‌رویه زیاد نشود */
const API_CACHE_LIMIT = 20;

/**
 * فایل‌هایی که هنگام نصب سرویس‌ورکر از پیش کش می‌شوند (App Shell).
 * صفحهٔ اصلی، صفحهٔ آفلاین، مانیفست و آیکون‌ها.
 */
const PRECACHE_URLS = [
  "/",
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

/* -------------------------------------------------------------------------- */
/*                      رویداد install: پیش‌کش پوستهٔ برنامه                    */
/* -------------------------------------------------------------------------- */

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      // نسخهٔ جدید بدون انتظار برای بسته شدن همهٔ تب‌های قدیمی فعال می‌شود
      .then(() => self.skipWaiting()),
  );
});

/* -------------------------------------------------------------------------- */
/*                  رویداد activate: پاک‌سازی کش‌های نسخه‌های قبلی               */
/* -------------------------------------------------------------------------- */

self.addEventListener("activate", (event) => {
  const currentCaches = [STATIC_CACHE, API_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("weather-") && !currentCaches.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      // کنترل تب‌های باز را بلافاصله به دست می‌گیریم
      .then(() => self.clients.claim()),
  );
});

/* -------------------------------------------------------------------------- */
/*                 رویداد fetch: مسیریابی درخواست‌ها به راهبرد مناسب             */
/* -------------------------------------------------------------------------- */

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // فقط درخواست‌های GET قابل کش هستند
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // ۱) ناوبری بین صفحه‌ها (بارگذاری HTML)
  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  // ۲) API پیش‌بینی هوا و کیفیت هوا
  if (
    url.hostname === "api.open-meteo.com" ||
    url.hostname === "air-quality-api.open-meteo.com"
  ) {
    event.respondWith(networkFirstApi(request));
    return;
  }

  // درخواست‌های دیگر دامنه‌ها (مثل جست‌وجوی شهر) را دست نمی‌زنیم
  if (url.origin !== self.location.origin) return;

  // ۳) فایل‌های ساخته‌شدهٔ Next.js با نام هش‌دار
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // ۴) سایر فایل‌های ثابت (آیکون‌ها، مانیفست و …)؛ به‌جز درخواست‌های داخلی Next
  if (!url.pathname.startsWith("/_next/")) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

/* -------------------------------------------------------------------------- */
/*                              توابع راهبردهای کش                             */
/* -------------------------------------------------------------------------- */

/**
 * اول شبکه برای صفحه‌ها.
 * نسخهٔ تازهٔ صفحه از شبکه گرفته و در کش ذخیره می‌شود؛ اگر شبکه در دسترس
 * نباشد، نسخهٔ کش‌شدهٔ همان صفحه (یا صفحهٔ اصلی) و در نهایت صفحهٔ آفلاین
 * نمایش داده می‌شود.
 */
async function networkFirstPage(request) {
  const cache = await caches.open(STATIC_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match("/")) ||
      (await cache.match("/offline.html")) ||
      Response.error()
    );
  }
}

/**
 * اول شبکه برای API هواشناسی.
 * هر پاسخ موفق در کش ذخیره می‌شود تا اگر کاربر بعداً آفلاین شد، آخرین
 * اطلاعات همان شهر نمایش داده شود. چون آدرس درخواست شامل مختصات است،
 * برای هر شهر یک ورودی جدا در کش وجود دارد.
 */
async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      trimCache(API_CACHE, API_CACHE_LIMIT);
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    // پاسخ کش‌شده‌ای هم نداریم؛ خطا را به صفحه برمی‌گردانیم تا پیام مناسب نمایش دهد
    throw error;
  }
}

/**
 * اول کش برای فایل‌های تغییرناپذیر.
 * اگر فایل در کش باشد بلافاصله برگردانده می‌شود؛ وگرنه از شبکه دانلود و
 * برای دفعات بعد ذخیره می‌شود.
 */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/**
 * نمایش از کش + به‌روزرسانی در پس‌زمینه (Stale-While-Revalidate).
 * نسخهٔ کش‌شده فوراً نمایش داده می‌شود (سرعت بالا) و هم‌زمان نسخهٔ تازه از
 * شبکه گرفته و جایگزین می‌شود تا دفعهٔ بعد به‌روز باشد.
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached || Response.error());

  return cached || networkPromise;
}

/**
 * محدود کردن تعداد ورودی‌های یک کش.
 * قدیمی‌ترین ورودی‌ها (که اول اضافه شده‌اند) حذف می‌شوند.
 */
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - maxItems; i++) {
    await cache.delete(keys[i]);
  }
}
