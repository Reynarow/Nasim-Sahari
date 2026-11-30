"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

/**
 * تایپ رویداد beforeinstallprompt.
 * این رویداد هنوز در تعاریف استاندارد TypeScript وجود ندارد (چون فعلاً فقط
 * مرورگرهای مبتنی بر Chromium آن را پشتیبانی می‌کنند)، پس خودمان تعریفش
 * می‌کنیم.
 */
interface BeforeInstallPromptEvent extends Event {
  /** نمایش پنجرهٔ نصب مرورگر */
  prompt: () => Promise<void>;
  /** نتیجهٔ انتخاب کاربر: پذیرفت یا رد کرد */
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

/**
 * دکمهٔ نصب اپلیکیشن (PWA Install Prompt)
 * ------------------------------------------------------------
 * روند کار:
 *   ۱. وقتی مرورگر تشخیص دهد برنامه قابل نصب است، رویداد
 *      `beforeinstallprompt` را ارسال می‌کند.
 *   ۲. ما جلوی نمایش خودکار بنر مرورگر را می‌گیریم و رویداد را نگه می‌داریم.
 *   ۳. دکمهٔ «نصب اپلیکیشن» در سربرگ ظاهر می‌شود.
 *   ۴. با کلیک کاربر، پنجرهٔ نصب مرورگر را نمایش می‌دهیم.
 *   ۵. پس از نصب (رویداد `appinstalled`) یا اگر برنامه از قبل به‌صورت نصب‌شده
 *      اجرا شده باشد، دکمه مخفی می‌شود.
 *
 * نکته: سافاری (iOS) این رویداد را ندارد؛ کاربران iPhone از منوی «Share» و
 * گزینهٔ «Add to Home Screen» برنامه را نصب می‌کنند و متادیتای لازم برای آن
 * در layout.tsx تعریف شده است.
 */
export default function InstallPrompt() {
  /** رویداد ذخیره‌شدهٔ نصب؛ تا وقتی null است یعنی نصب در دسترس نیست و دکمه نمایش داده نمی‌شود */
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  /* ---------- گوش دادن به رویدادهای نصب مرورگر ---------- */
  useEffect(() => {
    // اگر برنامه همین حالا در حالت نصب‌شده (standalone) اجرا می‌شود، دکمه لازم نیست
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    const handleBeforeInstall = (event: Event) => {
      // جلوگیری از نمایش خودکار بنر نصب مرورگر تا خودمان زمانش را کنترل کنیم
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    // پس از نصب موفق، دکمه را مخفی می‌کنیم
    const handleInstalled = () => setDeferredPrompt(null);

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  /** کلیک روی دکمه: نمایش پنجرهٔ نصب و منتظر ماندن برای تصمیم کاربر. */
  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    // هر رویداد فقط یک بار قابل استفاده است؛ چه کاربر نصب کند چه رد کند
    setDeferredPrompt(null);
  }

  if (!deferredPrompt) return null;

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="glass inline-flex animate-fade-in items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
    >
      <Download className="size-4" aria-hidden />
      نصب اپلیکیشن
    </button>
  );
}
