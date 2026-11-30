"use client";

import { useEffect, useState } from "react";

/**
 * ============================================================================
 *  Lightning — جلوهٔ رعدوبرق
 * ============================================================================
 *
 *  در فواصل زمانی تصادفی (هر ۴ تا ۱۱ ثانیه) یک «برخورد صاعقه» رخ می‌دهد که
 *  از دو بخش تشکیل شده است:
 *    ۱. درخشش کوتاه و چندمرحله‌ای کل صفحه (مثل نور واقعی رعدوبرق که چند
 *       بار پشت‌سرهم سوسو می‌زند)
 *    ۲. یک خط صاعقهٔ زیگزاگی با SVG که هر بار شکل تازه‌ای دارد
 *
 *  شکل صاعقه به‌صورت تصادفی با قدم‌های کوچک رو به پایین ساخته می‌شود و
 *  گاهی یک شاخهٔ فرعی هم از آن جدا می‌شود. انیمیشن‌ها با CSS (فقط opacity)
 *  اجرا می‌شوند و هزینهٔ پردازشی بسیار کمی دارند.
 * ============================================================================
 */

/** مدت هر برخورد صاعقه (میلی‌ثانیه)؛ باید با انیمیشن‌های CSS هماهنگ باشد */
const STRIKE_DURATION = 1100;

interface Strike {
  /** شناسهٔ یکتا؛ با تغییر آن React عنصر را از نو می‌سازد و انیمیشن دوباره اجرا می‌شود */
  id: number;
  /** مسیر SVG خط اصلی و شاخه‌ها */
  paths: string[];
}

/**
 * ساخت یک مسیر زیگزاگی رو به پایین در دستگاه مختصات ۰ تا ۱۰۰.
 * @param x نقطهٔ شروع افقی
 * @param y نقطهٔ شروع عمودی
 * @param length طول عمودی تقریبی صاعقه
 * @param jitter حداکثر انحراف افقی در هر قدم
 */
function zigzag(x: number, y: number, length: number, jitter: number) {
  const points: [number, number][] = [[x, y]];
  const endY = y + length;
  while (y < endY) {
    y += 3 + Math.random() * 5;
    x += (Math.random() - 0.5) * jitter * 2;
    points.push([x, y]);
  }
  return points;
}

/** تبدیل آرایهٔ نقاط به رشتهٔ مسیر SVG */
const toPath = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

/** ساخت یک صاعقهٔ کامل: خط اصلی + احتمالاً یک یا دو شاخهٔ فرعی کوتاه‌تر */
function createBolt(): string[] {
  const main = zigzag(10 + Math.random() * 80, -2, 45 + Math.random() * 25, 3.5);
  const paths = [toPath(main)];

  const branches = Math.random() < 0.7 ? (Math.random() < 0.4 ? 2 : 1) : 0;
  for (let i = 0; i < branches; i++) {
    // شاخه از یکی از نقاط میانی خط اصلی جدا می‌شود
    const [bx, by] = main[Math.floor(main.length * (0.25 + Math.random() * 0.45))];
    paths.push(toPath(zigzag(bx, by, 12 + Math.random() * 14, 4)));
  }
  return paths;
}

export default function Lightning() {
  /** صاعقهٔ در حال نمایش؛ null یعنی فعلاً آسمان آرام است */
  const [strike, setStrike] = useState<Strike | null>(null);

  /* ---------- زمان‌بندی تصادفی برخوردهای صاعقه ---------- */
  useEffect(() => {
    let scheduleTimer: ReturnType<typeof setTimeout>;
    let clearTimer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      // فاصلهٔ تصادفی تا صاعقهٔ بعدی، تا الگوی تکراری و مصنوعی نباشد
      const delay = 4000 + Math.random() * 7000;
      scheduleTimer = setTimeout(() => {
        setStrike({ id: Date.now(), paths: createBolt() });
        // پس از پایان انیمیشن، عنصر حذف می‌شود تا هیچ هزینه‌ای نداشته باشد
        clearTimer = setTimeout(() => setStrike(null), STRIKE_DURATION);
        schedule();
      }, delay);
    };

    // اولین صاعقه کمی زودتر می‌زند تا کاربر جلوه را ببیند
    scheduleTimer = setTimeout(() => {
      setStrike({ id: Date.now(), paths: createBolt() });
      clearTimer = setTimeout(() => setStrike(null), STRIKE_DURATION);
      schedule();
    }, 1500);

    return () => {
      clearTimeout(scheduleTimer);
      clearTimeout(clearTimer);
    };
  }, []);

  if (!strike) return null;

  return (
    <div key={strike.id} aria-hidden className="absolute inset-0">
      {/* درخشش کل صفحه */}
      <div
        className="absolute inset-0 bg-indigo-50"
        style={{ animation: `lightning-flash ${STRIKE_DURATION}ms ease-out both` }}
      />

      {/*
        خط صاعقه.
        viewBox صفر تا ۱۰۰ با preserveAspectRatio="none" به اندازهٔ کل صفحه
        کشیده می‌شود؛ vectorEffect="non-scaling-stroke" باعث می‌شود ضخامت خط
        با این کشیدگی تغییر نکند. سایهٔ آبی‌رنگ، هالهٔ نورانی صاعقه است.
      */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full drop-shadow-[0_0_8px_rgba(199,210,254,0.95)]"
        style={{ animation: `lightning-bolt ${STRIKE_DURATION}ms ease-out both` }}
      >
        {strike.paths.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="#f5f7ff"
            // خط اصلی ضخیم‌تر از شاخه‌هاست
            strokeWidth={i === 0 ? 2.4 : 1.3}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}
