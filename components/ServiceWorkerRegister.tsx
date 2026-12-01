"use client";

import { useEffect } from "react";

/**
 * ثبت سرویس‌ورکر (Service Worker Registration)
 * ------------------------------------------------------------
 * این کامپوننت هیچ چیزی رندر نمی‌کند؛ فقط یک بار پس از بارگذاری صفحه،
 * فایل public/sw.js را به‌عنوان سرویس‌ورکر در مرورگر ثبت می‌کند.
 *
 * چرا فقط در حالت production؟
 * در حالت توسعه (npm run dev) فایل‌ها مدام تغییر می‌کنند و کش شدن آن‌ها
 * توسط سرویس‌ورکر باعث می‌شود تغییرات دیده نشوند. پس در حالت توسعه، اگر
 * سرویس‌ورکری از قبل ثبت شده باشد، آن را حذف می‌کنیم.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    // مرورگرهای قدیمی یا حالت‌های خاص (مثل برخی پنجره‌های خصوصی) پشتیبانی ندارند
    if (!("serviceWorker" in navigator)) return;

    /* ---------- حالت توسعه: حذف سرویس‌ورکرهای قبلی ---------- */
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((r) => r.unregister()))
        .catch(() => {});
      return;
    }

    /* ---------- حالت production: ثبت سرویس‌ورکر ---------- */
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;

    // هر وقت سرویس‌ورکر جدید کنترل صفحه را به دست گرفت، صفحه را یک بار رفرش می‌کنیم
    // تا کاربر بلافاصله نسخهٔ جدید PWA را ببیند (نه نسخهٔ کش‌شدهٔ قبلی را)
    const handleControllerChange = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    let activeRegistration: ServiceWorkerRegistration | undefined;

    // ثبت پس از رویداد load انجام می‌شود تا با بارگذاری اولیهٔ صفحه رقابت نکند
    const register = () => {
      navigator.serviceWorker
        // updateViaCache: "none" یعنی مرورگر برای بررسی نسخهٔ جدید sw.js
        // همیشه سراغ شبکه برود، نه کش HTTP
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          activeRegistration = reg;
        })
        .catch((error) => {
          // شکست ثبت، برنامه را از کار نمی‌اندازد؛ فقط قابلیت آفلاین نخواهیم داشت
          console.warn("ثبت سرویس‌ورکر ناموفق بود:", error);
        });
    };

    // وقتی کاربر دوباره به اپ PWA برمی‌گردد، وجود نسخهٔ جدید را بررسی می‌کنیم
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        activeRegistration?.update().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("load", register);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
    };
  }, []);

  return null;
}
