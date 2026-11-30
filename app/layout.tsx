import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

/**
 * بارگذاری فونت وزیرمتن از طریق next/font.
 * مزیت این روش: فونت در زمان build دانلود و همراه برنامه سرو می‌شود،
 * پس به Google Fonts در زمان اجرا وابسته نیستیم، جابه‌جایی چیدمان
 * (Layout Shift) رخ نمی‌دهد و سرویس‌ورکر می‌تواند فونت را برای حالت
 * آفلاین کش کند.
 * زیرمجموعهٔ arabic برای حروف فارسی و latin برای اعداد و حروف انگلیسی است.
 */
const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

/**
 * اطلاعات متای صفحه.
 * علاوه بر عنوان و توضیحات، تنظیمات لازم برای نصب برنامه روی iOS هم اینجا
 * تعریف شده؛ چون سافاری از مانیفست برای آیکون و حالت تمام‌صفحه استفاده
 * نمی‌کند و تگ‌های مخصوص اپل را لازم دارد.
 */
export const metadata: Metadata = {
  title: "نسیم سحری | پیش‌بینی آب‌وهوا",
  description:
    "پیش‌بینی دقیق آب‌وهوای شهرهای ایران و جهان؛ وضعیت فعلی، ۲۴ ساعت آینده و ۷ روز پیش رو.",
  applicationName: "نسیم سحری",
  // آیکون تب مرورگر و آیکون صفحهٔ اصلی iPhone/iPad (apple-touch-icon)
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // تنظیمات اجرای تمام‌صفحه در iOS پس از «Add to Home Screen»
  appleWebApp: {
    capable: true,
    title: "نسیم سحری",
    // نوار وضعیت شفاف؛ محتوا زیر آن ادامه پیدا می‌کند (با safe-area جبران می‌شود)
    statusBarStyle: "black-translucent",
  },
  // جلوگیری از تبدیل خودکار اعداد (مثل فشار هوا) به لینک تلفن در iOS
  formatDetection: { telephone: false },
};

/**
 * تنظیمات viewport.
 * viewportFit: "cover" باعث می‌شود صفحه تمام نمایشگر را بپوشاند (حتی زیر
 * ناچ و نوار پایین گوشی)؛ فاصله‌گذاری امن با env(safe-area-inset-*) در
 * globals.css انجام می‌شود تا محتوا زیر این نواحی نرود.
 */
export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * چیدمان ریشهٔ برنامه.
 * ویژگی‌های lang="fa" و dir="rtl" روی تگ html باعث می‌شوند کل صفحه
 * (چینش، جهت متن، ترتیب عناصر flex و اسکرول افقی) راست‌به‌چپ شود.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="font-sans">
        {children}
        {/* ثبت سرویس‌ورکر برای کش و پشتیبانی آفلاین (فقط در production) */}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
