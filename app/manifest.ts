import type { MetadataRoute } from "next";

/**
 * مانیفست وب‌اپلیکیشن (Web App Manifest)
 * ------------------------------------------------------------
 * Next.js این فایل را به‌طور خودکار در آدرس /manifest.webmanifest سرو می‌کند
 * و تگ <link rel="manifest"> را هم به صفحه اضافه می‌کند.
 *
 * مرورگرها با خواندن این فایل تشخیص می‌دهند که سایت «قابل نصب» است و
 * هنگام نصب از نام، آیکون‌ها، رنگ‌ها و حالت نمایش تعریف‌شده در آن استفاده
 * می‌کنند تا برنامه مثل یک اپلیکیشن بومی (بدون نوار آدرس) اجرا شود.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // شناسهٔ ثابت برنامه؛ مرورگر با آن نسخه‌های نصب‌شده را از هم تشخیص می‌دهد
    id: "/",
    // نام کامل (در صفحهٔ نصب) و نام کوتاه (زیر آیکون در صفحهٔ اصلی گوشی)
    name: "نسیم سحری | پیش‌بینی آب‌وهوا",
    short_name: "نسیم سحری",
    description:
      "پیش‌بینی دقیق آب‌وهوای شهرهای ایران و جهان؛ وضعیت فعلی، ۲۴ ساعت آینده و ۷ روز پیش رو.",
    // صفحه‌ای که با باز کردن اپ نصب‌شده نمایش داده می‌شود و محدودهٔ آدرس‌های اپ
    start_url: "/",
    scope: "/",
    // standalone: اجرا در پنجرهٔ مستقل، بدون نوار آدرس و دکمه‌های مرورگر
    display: "standalone",
    // جهت و زبان متن‌های مانیفست (مهم برای نمایش درست نام فارسی)
    dir: "rtl",
    lang: "fa",
    // رنگ نوار وضعیت/عنوان و رنگ صفحهٔ آغازین (Splash) هنگام باز شدن اپ
    theme_color: "#0f172a",
    background_color: "#0f172a",
    categories: ["weather", "utilities"],
    /*
     * آیکون‌ها:
     *  • purpose "any": آیکون معمولی با گوشه‌های گرد و پس‌زمینهٔ شفاف
     *  • purpose "maskable": آیکون تمام‌قاب که اندروید آن را به شکل دلخواه
     *    (دایره، مربع گرد و …) برش می‌دهد؛ محتوای اصلی در «ناحیهٔ امن» مرکز
     *    قرار گرفته تا هنگام برش بریده نشود.
     *  • نسخهٔ SVG برای مرورگرهای دسکتاپ که آیکون برداری را ترجیح می‌دهند.
     */
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    // میانبرهای آیکون برنامه (با نگه داشتن انگشت روی آیکون در صفحهٔ اصلی گوشی)
    shortcuts: [
      {
        name: "آب‌وهوای موقعیت من",
        short_name: "موقعیت من",
        description: "نمایش آب‌وهوای موقعیت فعلی شما",
        url: "/?action=locate",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "جست‌وجوی شهر",
        short_name: "جست‌وجو",
        description: "جست‌وجوی سریع شهرهای ایران و جهان",
        url: "/?action=search",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
