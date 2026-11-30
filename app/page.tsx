import WeatherApp from "@/components/WeatherApp";

/**
 * صفحهٔ اصلی برنامه.
 * این فایل یک Server Component است و فقط کامپوننت اصلی سمت کاربر
 * (WeatherApp) را رندر می‌کند؛ تمام تعامل‌ها و دریافت داده در آن انجام
 * می‌شود، چون به APIهای مرورگر (مثل Geolocation) نیاز داریم.
 */
export default function Home() {
  return <WeatherApp />;
}
