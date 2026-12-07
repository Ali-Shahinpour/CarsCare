import { useEffect, useRef, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BellRing, CheckCircle2, Droplets, MessageSquareText, ShieldCheck } from "lucide-react";

const HEADLINE = ["خودروی", "شما", "هیچ‌وقت", "سرویسی", "را", "از", "دست", "نمی‌دهد"];

/** بخش اول: تصویر سینمایی با پارالاکس، چراغ‌های جاده، کیلومترشمار زنده و کارت‌های شناور */
export function Hero({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.35]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const gaugeRotate = useTransform(scrollYProgress, [0, 0.8], [0, 18]);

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
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#05070d]/55 via-[#05070d]/65 to-[#05070d]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(0.6_0.17_215/0.25),transparent_55%),radial-gradient(ellipse_at_bottom_left,oklch(0.7_0.18_60/0.18),transparent_50%)]" />
      <div className="cc-grid-bg absolute inset-0 -z-10" />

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
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-cyan-400" />
            </span>
            دستیار هوشمند نگهداری خودرو · با پیامک یادآور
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
            تاریخچه سرویس، تخمین کارکرد روزانه، سررسید بیمه و معاینه فنی و هزینه‌ها — همه در یک
            داشبورد فارسی. نزدیک هر موعد، پیامک می‌گیرید.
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
            className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-slate-400 lg:justify-start"
          >
            {["بدون نیاز به نصب", "تقویم شمسی", "اطلاعات کاملاً خصوصی"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" /> {t}
              </span>
            ))}
          </motion.div>
        </div>

        <HeroVisual sx={sx} sy={sy} gaugeRotate={gaugeRotate} />
      </motion.div>

      {/* نشانگر اسکرول */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[11px] text-slate-400"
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

function HeroVisual({
  sx,
  sy,
  gaugeRotate,
}: {
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  gaugeRotate: MotionValue<number>;
}) {
  const rotY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const chipX1 = useTransform(sx, [-0.5, 0.5], [-30, 30]);
  const chipY1 = useTransform(sy, [-0.5, 0.5], [-20, 20]);
  const chipX2 = useTransform(sx, [-0.5, 0.5], [25, -25]);
  const chipY2 = useTransform(sy, [-0.5, 0.5], [18, -18]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px] [perspective:1200px]">
      <motion.div
        initial={{ opacity: 0, scale: 0.8, rotate: -20 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ delay: 0.4, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        style={{ rotateX: rotX, rotateY: rotY }}
        className="absolute inset-[8%] [transform-style:preserve-3d]"
      >
        <Speedometer extraRotate={gaugeRotate} />
      </motion.div>

      <motion.div style={{ x: chipX1, y: chipY1 }} className="absolute -right-2 top-[8%] sm:right-0">
        <FloatingChip delay={1.2} icon={<Droplets className="size-4 text-amber-300" />} title="روغن موتور" value="۴۲۰ کیلومتر مانده" tone="amber" />
      </motion.div>
      <motion.div style={{ x: chipX2, y: chipY2 }} className="absolute -left-2 top-[42%] sm:left-0">
        <FloatingChip delay={1.45} icon={<ShieldCheck className="size-4 text-emerald-300" />} title="بیمه ثالث" value="۱۲ روز تا تمدید" tone="emerald" />
      </motion.div>
      <motion.div style={{ x: chipX1, y: chipY2 }} className="absolute bottom-[4%] right-[12%]">
        <FloatingChip delay={1.7} icon={<MessageSquareText className="size-4 text-cyan-300" />} title="پیامک ارسال شد" value="یادآور معاینه فنی" tone="cyan" />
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
    amber: "shadow-[0_0_40px_-8px_rgba(245,158,11,0.55)]",
    emerald: "shadow-[0_0_40px_-8px_rgba(16,185,129,0.55)]",
    cyan: "shadow-[0_0_40px_-8px_rgba(6,182,212,0.55)]",
  }[tone];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 200, damping: 16 }}
    >
      <div
        className={`cc-float flex items-center gap-2.5 rounded-2xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 backdrop-blur-xl ${ring}`}
        style={{ animationDelay: `${delay}s` }}
      >
        <span className="flex size-8 items-center justify-center rounded-xl bg-white/5">{icon}</span>
        <div className="text-start">
          <p className="text-[11px] text-slate-400">{title}</p>
          <p className="text-xs font-bold text-white">{value}</p>
        </div>
      </div>
    </motion.div>
  );
}

/** کیلومترشمار SVG با عقربه‌ای که بالا می‌رود و با اسکرول تکان می‌خورد */
function Speedometer({ extraRotate }: { extraRotate: MotionValue<number> }) {
  const needle = useMotionValue(-120);
  const spring = useSpring(needle, { stiffness: 40, damping: 9 });
  const total = useTransform([spring, extraRotate], (v: number[]) => (v[0] ?? 0) + (v[1] ?? 0));

  useEffect(() => {
    const t1 = setTimeout(() => needle.set(115), 700);
    const t2 = setTimeout(() => needle.set(35), 1900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [needle]);

  const ticks = Array.from({ length: 41 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 400" className="size-full drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
      <defs>
        <radialGradient id="g-face" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#141b2b" />
          <stop offset="100%" stopColor="#05070d" />
        </radialGradient>
        <linearGradient id="g-arc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="60%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#g-face)" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
      <circle cx="200" cy="200" r="172" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="18" />
      <motion.path
        d="M 72 300 A 150 150 0 1 1 328 300"
        fill="none"
        stroke="url(#g-arc)"
        strokeWidth="8"
        strokeLinecap="round"
        filter="url(#glow)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.6, duration: 1.6, ease: "easeInOut" }}
      />
      {ticks.map((i) => {
        const a = ((-120 + i * 6) * Math.PI) / 180;
        const major = i % 5 === 0;
        const r1 = major ? 128 : 134;
        const r2 = 142;
        return (
          <line
            key={i}
            x1={200 + r1 * Math.sin(a)}
            y1={200 - r1 * Math.cos(a)}
            x2={200 + r2 * Math.sin(a)}
            y2={200 - r2 * Math.cos(a)}
            stroke={i > 32 ? "#f59e0b" : "rgba(255,255,255,0.45)"}
            strokeWidth={major ? 3 : 1.2}
          />
        );
      })}
      {[0, 40, 80, 120, 160, 200, 240, 280].map((v, i) => {
        const a = ((-120 + i * 30) * Math.PI) / 180;
        return (
          <text
            key={v}
            x={200 + 108 * Math.sin(a)}
            y={200 - 108 * Math.cos(a) + 5}
            textAnchor="middle"
            fontSize="13"
            fill="rgba(255,255,255,0.6)"
            fontFamily="ui-monospace, monospace"
          >
            {v}
          </text>
        );
      })}
      <text x="200" y="262" textAnchor="middle" fontSize="12" fill="rgba(148,163,184,0.9)">
        CarsCare
      </text>
      <text x="200" y="292" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff" fontFamily="ui-monospace, monospace">
        128,450
      </text>
      <text x="200" y="310" textAnchor="middle" fontSize="10" fill="rgba(148,163,184,0.8)">
        KM
      </text>
      <motion.g style={{ rotate: total }}>
        {/* دایره نامرئی تا مرکز چرخش دقیقاً وسط صفحه باشد */}
        <circle cx="200" cy="200" r="140" fill="transparent" />
        <polygon points="196,205 204,205 201,70 199,70" fill="#f97316" filter="url(#glow)" />
      </motion.g>
      <circle cx="200" cy="200" r="16" fill="#0b1220" stroke="#f97316" strokeWidth="3" />
      <circle cx="200" cy="200" r="5" fill="#f97316" />
      <g transform="translate(150 330)">
        <rect width="100" height="22" rx="11" fill="rgba(16,185,129,0.12)" stroke="rgba(16,185,129,0.5)" />
        <circle cx="16" cy="11" r="4" fill="#10b981">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <text x="58" y="15" textAnchor="middle" fontSize="10" fill="#6ee7b7">
          همه‌چیز مرتب
        </text>
      </g>
      <BellIcon />
    </svg>
  );
}

function BellIcon() {
  return (
    <g transform="translate(186 140)" opacity="0.85">
      <foreignObject width="28" height="28">
        <BellRing className="size-7 text-cyan-300" />
      </foreignObject>
    </g>
  );
}
