"use client";

import { useEffect, useRef } from "react";

/**
 * ============================================================================
 *  ParticleCanvas — موتور ذرات سبک با HTML5 Canvas
 * ============================================================================
 *
 *  این کامپوننت یک بوم (canvas) تمام‌صفحه می‌سازد و یکی از چهار نوع ذره را
 *  روی آن متحرک می‌کند:
 *    • rain  → قطره‌های مورب باران
 *    • snow  → دانه‌های برف با حرکت نوسانی افقی
 *    • stars → ستاره‌های چشمک‌زن آسمان شب
 *    • dust  → ذرات نور معلق در هوای آفتابی
 *
 *  چرا Canvas و نه صدها عنصر HTML؟
 *  متحرک کردن چند صد عنصر DOM، مرورگر را مجبور به مدیریت صدها لایه می‌کند؛
 *  اما در Canvas همه‌چیز روی یک لایه کشیده می‌شود و بسیار سبک‌تر است.
 *
 *  ترفندهای کارایی برای حفظ ۶۰ فریم بر ثانیه:
 *    ۱. ذرات در ۳ «لایهٔ عمق» (دور، میانی، نزدیک) گروه‌بندی می‌شوند و همهٔ
 *       ذرات یک لایه با یک فرمان stroke/fill کشیده می‌شوند، نه تک‌تک.
 *    ۲. تعداد ذرات با مساحت صفحه متناسب است؛ گوشی ذرات کمتری می‌گیرد.
 *    ۳. وضوح بوم حداکثر ۲ برابر پیکسل‌های CSS است (حتی در نمایشگرهای ۳x).
 *    ۴. حرکت بر اساس زمان سپری‌شده (delta time) محاسبه می‌شود، پس در
 *       نمایشگرهای ۱۲۰ هرتز هم سرعت ذرات یکسان می‌ماند.
 *    ۵. requestAnimationFrame در تب‌های پنهان خودبه‌خود متوقف می‌شود.
 * ============================================================================
 */

export type ParticleMode = "rain" | "snow" | "stars" | "dust";

interface ParticleCanvasProps {
  mode: ParticleMode;
  /** شدت جلوه بین ۰ و ۱ (مثلاً نم‌نم باران ≈ ۰٫۲۵ و رگبار شدید = ۱) */
  intensity?: number;
  /** اگر true باشد فقط یک فریم ثابت کشیده می‌شود (برای کاربرانی که حرکت کمتر می‌خواهند) */
  still?: boolean;
}

/** یک ذره؛ فیلدها بسته به نوع جلوه معنای کمی متفاوت دارند. */
interface Particle {
  x: number;
  y: number;
  /** طول قطره یا شعاع دانه/ستاره */
  size: number;
  /** سرعت حرکت عمودی (پیکسل در هر فریم ۶۰ هرتز) */
  speed: number;
  /** فاز نوسان (برای تاب خوردن برف یا چشمک زدن ستاره) */
  phase: number;
  /** سرعت تغییر فاز */
  phaseSpeed: number;
  /** لایهٔ عمق: ۰ دور، ۱ میانی، ۲ نزدیک */
  layer: 0 | 1 | 2;
}

/** تعداد پایهٔ ذرات برای یک نمایشگر ۱۴۴۰×۹۰۰ با شدت کامل. */
const BASE_COUNT: Record<ParticleMode, number> = {
  rain: 420,
  snow: 240,
  stars: 190,
  dust: 45,
};

/** شیب باران: به ازای هر پیکسل سقوط، چند پیکسل جابه‌جایی افقی (اثر باد) */
const RAIN_SLANT = 0.22;

/** عدد تصادفی بین min و max */
const rand = (min: number, max: number) => min + Math.random() * (max - min);

export default function ParticleCanvas({
  mode,
  intensity = 1,
  still = false,
}: ParticleCanvasProps) {
  /** ارجاع به عنصر canvas برای دسترسی به context رسم */
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /* ---------- راه‌اندازی بوم، ساخت ذرات و حلقهٔ انیمیشن ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frameId = 0;
    let lastTime = performance.now();

    /** سرعت کلی وابسته به شدت؛ بارش شدیدتر، سریع‌تر هم می‌بارد */
    const speedFactor = 0.7 + 0.5 * intensity;

    /**
     * ساخت یک ذرهٔ تازه.
     * @param initial اگر true باشد، ذره در جای تصادفی کل صفحه قرار می‌گیرد
     *                (شروع اولیه)؛ وگرنه بالای صفحه متولد می‌شود.
     */
    function createParticle(initial: boolean): Particle {
      const layer = (Math.random() < 0.45 ? 0 : Math.random() < 0.65 ? 1 : 2) as 0 | 1 | 2;

      switch (mode) {
        case "rain": {
          const size = rand(10, 18) + layer * 6; // قطره‌های نزدیک‌تر بلندترند
          return {
            // چون باران مورب است، از کمی چپ‌تر از صفحه هم متولد می‌شود تا گوشهٔ
            // پایین‌چپ خالی نماند
            x: rand(-height * RAIN_SLANT, width),
            y: initial ? rand(-height, height) : rand(-height * 0.25, -size),
            size,
            speed: (rand(11, 15) + layer * 5) * speedFactor,
            phase: 0,
            phaseSpeed: 0,
            layer,
          };
        }
        case "snow":
          return {
            x: rand(0, width),
            y: initial ? rand(-height, height) : rand(-40, -5),
            size: rand(1.2, 2) + layer * 0.9,
            speed: (rand(0.45, 0.8) + layer * 0.35) * speedFactor,
            phase: rand(0, Math.PI * 2),
            phaseSpeed: rand(0.01, 0.025),
            layer,
          };
        case "stars":
          return {
            // ستاره‌ها بیشتر در بخش بالایی آسمان پخش می‌شوند
            x: rand(0, width),
            y: Math.pow(Math.random(), 1.4) * height * 0.85,
            size: rand(0.5, 1) + layer * 0.45,
            speed: 0,
            phase: rand(0, Math.PI * 2),
            phaseSpeed: rand(0.015, 0.05),
            layer,
          };
        case "dust":
          return {
            x: rand(0, width),
            y: initial ? rand(0, height) : height + 10,
            size: rand(1, 2.4) + layer * 0.8,
            speed: rand(0.12, 0.35), // ذرات غبار آرام به سمت بالا شناورند
            phase: rand(0, Math.PI * 2),
            phaseSpeed: rand(0.006, 0.015),
            layer,
          };
      }
    }

    /**
     * تنظیم اندازهٔ بوم با اندازهٔ پنجره و ساخت دوبارهٔ ذرات.
     * بوم با ضریب devicePixelRatio بزرگ‌تر ساخته می‌شود تا در نمایشگرهای
     * پرتراکم (Retina) تیز دیده شود، اما این ضریب حداکثر ۲ است.
     */
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // تعداد ذرات متناسب با مساحت صفحه (بین ۳۵٪ تا ۱۳۰٪ مقدار پایه)
      const areaFactor = Math.min(Math.max((width * height) / (1440 * 900), 0.35), 1.3);
      // برای باران و برف، شدت روی تعداد هم اثر دارد (حداقل ۲۵٪)
      const intensityFactor = mode === "rain" || mode === "snow" ? Math.max(intensity, 0.25) : 1;
      const count = Math.round(BASE_COUNT[mode] * areaFactor * intensityFactor);

      particles = Array.from({ length: count }, () => createParticle(true));
    }

    /* ---------------- به‌روزرسانی موقعیت ذرات ---------------- */
    /** @param dt ضریب زمان نسبت به یک فریم ۶۰ هرتز (۱ یعنی دقیقاً ۱۶٫۷ میلی‌ثانیه) */
    function update(dt: number) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        switch (mode) {
          case "rain":
            p.y += p.speed * dt;
            p.x += p.speed * RAIN_SLANT * dt;
            // قطره‌ای که از پایین صفحه خارج شده، دوباره از بالا متولد می‌شود
            if (p.y - p.size > height) particles[i] = createParticle(false);
            break;
          case "snow":
            p.y += p.speed * dt;
            p.phase += p.phaseSpeed * dt;
            // رانش ملایم افقی ثابت (باد) + چرخش از لبه‌ها
            p.x += 0.15 * dt;
            if (p.x > width + 10) p.x = -10;
            if (p.y - p.size > height) particles[i] = createParticle(false);
            break;
          case "stars":
            p.phase += p.phaseSpeed * dt;
            break;
          case "dust":
            p.y -= p.speed * dt;
            p.phase += p.phaseSpeed * dt;
            p.x += Math.sin(p.phase) * 0.15 * dt;
            if (p.y < -10) particles[i] = createParticle(false);
            break;
        }
      }
    }

    /* ---------------------- رسم یک فریم ---------------------- */
    function draw() {
      ctx!.clearRect(0, 0, width, height);

      switch (mode) {
        case "rain": {
          // شفافیت و ضخامت هر لایه؛ قطره‌های نزدیک پررنگ‌تر و ضخیم‌ترند.
          // شدت بارش، کل شفافیت را هم کمی کم یا زیاد می‌کند.
          const alpha = [0.18, 0.3, 0.45].map((a) => a * (0.65 + 0.35 * intensity));
          const lineWidth = [0.8, 1.1, 1.5];
          ctx!.lineCap = "round";
          for (let layer = 0; layer < 3; layer++) {
            ctx!.beginPath();
            for (const p of particles) {
              if (p.layer !== layer) continue;
              // خط از نوک پایینی قطره به سمت بالا و عقب (در جهت مخالف حرکت)
              ctx!.moveTo(p.x, p.y);
              ctx!.lineTo(p.x - p.size * RAIN_SLANT, p.y - p.size);
            }
            ctx!.strokeStyle = `rgba(210, 225, 255, ${alpha[layer]})`;
            ctx!.lineWidth = lineWidth[layer];
            ctx!.stroke();
          }
          break;
        }

        case "snow": {
          const alpha = [0.45, 0.7, 0.9];
          for (let layer = 0; layer < 3; layer++) {
            ctx!.beginPath();
            for (const p of particles) {
              if (p.layer !== layer) continue;
              // موقعیت افقی نهایی = موقعیت پایه + نوسان سینوسی (تاب خوردن دانه)
              const x = p.x + Math.sin(p.phase) * (6 + p.layer * 6);
              ctx!.moveTo(x + p.size, p.y);
              ctx!.arc(x, p.y, p.size, 0, Math.PI * 2);
            }
            ctx!.fillStyle = `rgba(255, 255, 255, ${alpha[layer]})`;
            ctx!.fill();
          }
          break;
        }

        case "stars": {
          // هر ستاره شفافیت متفاوتی دارد (چشمک)، پس تک‌تک رسم می‌شوند؛
          // تعدادشان کم است و fillRect بسیار سریع است.
          ctx!.fillStyle = "#f8fafc";
          for (const p of particles) {
            const twinkle = 0.55 + Math.sin(p.phase) * 0.45;
            ctx!.globalAlpha = Math.max(0.05, twinkle * (0.45 + p.layer * 0.25));
            const s = p.size * 2;
            ctx!.fillRect(p.x - p.size, p.y - p.size, s, s);
          }
          ctx!.globalAlpha = 1;
          break;
        }

        case "dust": {
          ctx!.fillStyle = "#fff7d6";
          for (const p of particles) {
            ctx!.globalAlpha = 0.18 + (Math.sin(p.phase * 2) + 1) * 0.12;
            ctx!.beginPath();
            ctx!.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx!.fill();
          }
          ctx!.globalAlpha = 1;
          break;
        }
      }
    }

    /* ---------------------- حلقهٔ انیمیشن ---------------------- */
    function loop(now: number) {
      // اگر تب مدتی پنهان بوده، dt را محدود می‌کنیم تا ذرات ناگهان جهش نکنند
      const dt = Math.min((now - lastTime) / (1000 / 60), 3);
      lastTime = now;
      update(dt);
      draw();
      frameId = requestAnimationFrame(loop);
    }

    resize();
    if (still) {
      draw(); // فقط یک فریم ثابت
    } else {
      frameId = requestAnimationFrame(loop);
    }

    // با تغییر اندازهٔ پنجره (یا چرخش گوشی) بوم و ذرات از نو ساخته می‌شوند
    const handleResize = () => {
      resize();
      if (still) draw();
    };
    window.addEventListener("resize", handleResize);

    /* پاک‌سازی: توقف حلقه و حذف شنونده هنگام تغییر جلوه یا خروج از صفحه */
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [mode, intensity, still]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
}
