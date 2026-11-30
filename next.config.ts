import type { NextConfig } from "next";

// پیکربندی Next.js
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // ریشهٔ پروژه را صریحاً مشخص می‌کنیم؛ در غیر این صورت Next.js به‌خاطر وجود
  // فایل package-lock.json در پوشه‌های بالاتر، ریشه را اشتباه تشخیص می‌دهد.
  turbopack: {
    root: process.cwd(),
  },

  /**
   * هدرهای اختصاصی فایل سرویس‌ورکر.
   * sw.js نباید در کش HTTP مرورگر یا CDN بماند؛ وگرنه نسخهٔ جدید آن پس از
   * انتشار، تا مدت‌ها به دست کاربران نمی‌رسد.
   */
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
