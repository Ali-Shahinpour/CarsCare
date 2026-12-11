import { useEffect, useRef, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { CheckCircle2, Droplets, MessageSquareText } from "lucide-react";
import { Mascot } from "./mascot";

const HEADLINE = ["خودروی", "شما", "هیچ‌وقت", "سرویسی", "را", "از", "دست", "نمی‌دهد"];

/** بخش اول: تصویر سینمایی با پارالاکس، چراغ‌های جاده، کیلومترشمار زنده و کارت‌های شناور */
export function Hero({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.35]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // پارالاکس با حرکت ماوس
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, my]);

  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-20"
      aria-label="معرفی مراقب خودرو"
    >
      {/* تصویر پس‌زمینه */}
      <motion.div
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/mercedes-sunset.jpg')",
          scale: bgScale,
          y: bgY,
        }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1f2b45]/30 via-[#1f2b45]/55 to-[#1f2b45]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(0.6_0.17_262/0.25),transparent_55%),radial-gradient(ellipse_at_bottom_left,oklch(0.7_0.18_95/0.18),transparent_50%)]" />

      {/* چراغ‌های جاده */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[18%] -z-10 h-40 overflow-hidden opacity-70">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`cc-streak ${i % 2 ? "cyan" : ""}`}
            style={{ top: `${i * 18}%`, animationDelay: `${i * 0.6}s`, animationDuration: `${2.8 + (i % 3)}s` }}
          />
        ))}
      </div>

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 lg:grid-cols-[1.15fr_1fr]"
      >
        <div className="text-center lg:text-start">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-blue-200 backdrop-blur"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-blue-400" />
            </span>
            یادآور هوشمند سرویس خودرو
          </motion.span>

          <h1 className="mt-6 text-4xl font-black leading-[1.35] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {HEADLINE.map((word, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 40, filter: "blur(12px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className={`inline-block ${i === 2 || i === 3 ? "cc-text-gradient" : ""}`}
              >
                {word}
                {i < HEADLINE.length - 1 && " "}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
            className="mx-auto mt-6 max-w-xl text-base leading-8 text-slate-300 lg:mx-0 md:text-lg"
          >
            سرویس‌ها، بیمه، معاینه فنی و هزینه‌ها در یک جا. نزدیک هر موعد پیامک می‌گیرید.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.7 }}
            className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start"
          >
            {children}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3, duration: 0.8 }}
            className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-slate-300 lg:justify-start"
          >
            {["رایگان شروع کنید", "تقویم شمسی", "بدون نصب"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" /> {t}
              </span>
            ))}
          </motion.div>
        </div>

        <HeroVisual sx={sx} sy={sy} />
      </motion.div>

      {/* نشانگر اسکرول */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[11px] text-slate-300"
      >
        اسکرول کنید
        <span className="flex h-9 w-5 justify-center rounded-full border border-white/25 pt-1.5">
          <motion.span
            animate={{ y: [0, 12, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="h-2 w-1 rounded-full bg-white/80"
          />
        </span>
      </motion.div>
    </section>
  );
}

function HeroVisual({ sx, sy }: { sx: MotionValue<number>; sy: MotionValue<number> }) {
  const chipX1 = useTransform(sx, [-0.5, 0.5], [-24, 24]);
  const chipY1 = useTransform(sy, [-0.5, 0.5], [-16, 16]);
  const chipX2 = useTransform(sx, [-0.5, 0.5], [20, -20]);
  const chipY2 = useTransform(sy, [-0.5, 0.5], [14, -14]);

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      {/* هاله پشت آدمک */}
      <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.35),rgba(59,130,246,0.25)_45%,transparent_70%)] blur-2xl" />
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.3, duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="relative"
      >
        <Mascot className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" />
      </motion.div>

      <motion.div style={{ x: chipX1, y: chipY1 }} className="absolute -right-2 top-[12%] sm:-right-6">
        <FloatingChip delay={1.1} icon={<Droplets className="size-4 text-yellow-300" />} title="تعویض روغن" value="۴۲۰ کیلومتر مانده" tone="amber" />
      </motion.div>
      <motion.div style={{ x: chipX2, y: chipY2 }} className="absolute -left-2 bottom-[18%] sm:-left-8">
        <FloatingChip delay={1.4} icon={<MessageSquareText className="size-4 text-blue-300" />} title="پیامک" value="بیمه ثالث: ۳ روز مانده" tone="cyan" />
      </motion.div>
    </div>
  );
}

function FloatingChip({
  icon,
  title,
  value,
  tone,
  delay,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  tone: "amber" | "emerald" | "cyan";
  delay: number;
}) {
  const ring = {
    amber: "shadow-[0_0_40px_-8px_rgba(250,204,21,0.55)]",
    emerald: "shadow-[0_0_40px_-8px_rgba(16,185,129,0.55)]",
    cyan: "shadow-[0_0_40px_-8px_rgba(59,130,246,0.55)]",
  }[tone];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 200, damping: 16 }}
    >
      <div
        className={`cc-float flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#2c3a5c]/80 px-3.5 py-2.5 backdrop-blur-xl ${ring}`}
        style={{ animationDelay: `${delay}s` }}
      >
        <span className="flex size-8 items-center justify-center rounded-xl bg-white/5">{icon}</span>
        <div className="text-start">
          <p className="text-[11px] text-slate-300">{title}</p>
          <p className="text-xs font-bold text-white">{value}</p>
        </div>
      </div>
    </motion.div>
  );
}
