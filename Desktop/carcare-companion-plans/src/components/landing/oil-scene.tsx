import { useEffect, useRef, useState, type RefObject } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BellRing, Droplets, Gauge, MessageSquareText } from "lucide-react";
import { toPersianDigits } from "@/lib/format";

/** یک attribute از المان SVG را به یک MotionValue وصل می‌کند (مستقل از نسخه framer-motion) */
function useAttr<T extends Element>(ref: RefObject<T | null>, attr: string, value: MotionValue<string>) {
  useEffect(() => {
    ref.current?.setAttribute(attr, value.get());
  }, [ref, attr, value]);
  useMotionValueEvent(value, "change", (v) => ref.current?.setAttribute(attr, v));
}

const STEPS = [
  {
    icon: Droplets,
    title: "هر سرویس را در چند ثانیه ثبت کنید",
    text: "تعویض روغن، فیلتر، لنت یا تسمه تایم را با تاریخ شمسی، کیلومتر و هزینه ثبت کنید. تاریخچه کامل همیشه همراه شماست.",
  },
  {
    icon: Gauge,
    title: "مراقب خودرو کارکرد شما را تخمین می‌زند",
    text: "از روی دو سرویس آخر، میانگین کارکرد روزانه محاسبه می‌شود تا بدانید دقیقاً کی به موعد بعدی می‌رسید.",
  },
  {
    icon: MessageSquareText,
    title: "قبل از موعد، پیامک می‌گیرید",
    text: "چند روز مانده به سررسید سرویس، بیمه یا معاینه فنی، پیامک یادآور برایتان ارسال می‌شود. دیگر هیچ موعدی فراموش نمی‌شود.",
  },
];

/**
 * صحنه اسکرولی: بطری روغن می‌آید، درِ موتور باز می‌شود، روغن ریخته می‌شود،
 * سطح روغن بالا می‌آید و در پایان موتور روشن می‌شود.
 */
export function OilScene() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [pouring, setPouring] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    setStep(v < 0.33 ? 0 : v < 0.7 ? 1 : 2);
    setRunning(v > 0.86);
    setPouring(v > 0.27 && v < 0.76);
  });

  // بطری: ورود ← کج شدن ← ریختن ← برگشت و خروج
  const bx = useTransform(p, [0, 0.12, 0.22, 0.78, 0.88, 1], [560, 470, 395, 395, 470, 600]);
  const by = useTransform(p, [0, 0.12, 0.22, 0.78, 0.88, 1], [-260, 10, 118, 118, 10, -260]);
  const br = useTransform(p, [0, 0.12, 0.24, 0.76, 0.88], [0, 0, -128, -128, 0]);
  const bottleT = useTransform([bx, by, br], (v: number[]) => `translate(${v[0]} ${v[1]}) rotate(${v[2]})`);

  // درِ روغن موتور: باز شدن و کنار رفتن
  const cr = useTransform(p, [0.06, 0.16, 0.84, 0.92], [0, -540, -540, 0]);
  const cy = useTransform(p, [0.06, 0.16, 0.84, 0.92], [205, 165, 165, 205]);
  const cx = useTransform(p, [0.12, 0.18, 0.82, 0.88], [395, 300, 300, 395]);
  const capT = useTransform([cx, cy, cr], (v: number[]) => `translate(${v[0]} ${v[1]}) rotate(${v[2]})`);

  // جریان روغن
  const streamTop = useTransform(p, [0.22, 0.27, 0.72, 0.77], [122, 122, 122, 205]);
  const streamBottom = useTransform(p, [0.22, 0.27, 0.72, 0.77], [122, 208, 208, 208]);
  const streamY1 = useTransform(streamTop, (v) => String(v));
  const streamY2 = useTransform(streamBottom, (v) => String(v));
  const streamOpacity = useTransform(p, [0.21, 0.23, 0.76, 0.78], [0, 1, 1, 0]);

  // سطح روغن در کارتر
  const level = useTransform(p, [0.28, 0.78], [0, 1], { clamp: true });
  const oilT = useTransform(level, (v) => `translate(0 ${70 - v * 62})`);
  const percent = useTransform(level, (v) => `${toPersianDigits(Math.round(v * 100))}٪`);
  const dipScale = level;

  const bottleRef = useRef<SVGGElement>(null);
  const capRef = useRef<SVGGElement>(null);
  const oilRef = useRef<SVGGElement>(null);
  const s1 = useRef<SVGLineElement>(null);
  const s2 = useRef<SVGLineElement>(null);
  useAttr(bottleRef, "transform", bottleT);
  useAttr(capRef, "transform", capT);
  useAttr(oilRef, "transform", oilT);
  useAttr(s1, "y1", streamY1);
  useAttr(s1, "y2", streamY2);
  useAttr(s2, "y1", streamY1);
  useAttr(s2, "y2", streamY2);

  const sceneScale = useTransform(p, [0, 0.1], [0.85, 1]);
  const sceneOpacity = useTransform(p, [0, 0.06], [0.3, 1]);

  return (
    <section ref={ref} id="services" className="relative h-[340vh]" aria-label="نحوه کار مراقب خودرو">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-14 lg:pt-0">
        <div
          className={`pointer-events-none absolute inset-0 transition-colors duration-700 ${
            running
              ? "bg-[radial-gradient(circle_at_30%_50%,oklch(0.7_0.17_160/0.18),transparent_55%)]"
              : "bg-[radial-gradient(circle_at_30%_50%,oklch(0.75_0.17_65/0.14),transparent_55%)]"
          }`}
        />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 lg:grid-cols-2 lg:gap-12">
          {/* متن مراحل */}
          <div className="order-2 mt-8 lg:order-1 lg:mt-0">
            <p className="mb-3 text-xs font-semibold tracking-widest text-amber-300">چطور کار می‌کند؟</p>
            <h2 className="text-xl font-black leading-tight text-white md:text-4xl">
              مثل یک <span className="cc-text-gradient">مکانیک شخصی</span> که هیچ‌چیز را فراموش نمی‌کند
            </h2>
            <ol className="mt-4 grid gap-2 md:mt-8 md:gap-4">
              {STEPS.map((s, i) => {
                const active = step === i;
                const done = step > i;
                return (
                  <li
                    key={s.title}
                    className={`relative flex gap-4 rounded-2xl border p-3 transition-all duration-500 md:p-4 ${
                      active
                        ? "border-amber-400/40 bg-white/[0.06] shadow-[0_0_50px_-15px_rgba(245,158,11,0.6)]"
                        : "border-white/5 bg-white/[0.02] opacity-50"
                    }`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${
                        active ? "bg-amber-400 text-slate-950" : done ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-slate-400"
                      }`}
                    >
                      <s.icon className="size-5" />
                    </span>
                    <div>
                      <p className="font-bold text-white">{s.title}</p>
                      <p
                        className={`grid text-sm leading-7 text-slate-300 transition-all duration-500 ${
                          active ? "mt-1 grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <span className="overflow-hidden">{s.text}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* صحنه موتور */}
          <motion.div style={{ scale: sceneScale, opacity: sceneOpacity }} className="relative order-1 lg:order-2">
            <div className="relative mx-auto flex max-w-[300px] items-end gap-3 sm:max-w-[480px] lg:max-w-[600px]">
              <svg viewBox="0 0 600 580" className="w-full overflow-visible" role="img" aria-label="ریختن روغن در موتور">
                <defs>
                  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b4458" />
                    <stop offset="50%" stopColor="#1d2433" />
                    <stop offset="100%" stopColor="#0f141f" />
                  </linearGradient>
                  <linearGradient id="cover" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="100%" stopColor="#7f1d1d" />
                  </linearGradient>
                  <linearGradient id="oil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fcd34d" />
                    <stop offset="45%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#92400e" />
                  </linearGradient>
                  <linearGradient id="bottle" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0e7490" />
                    <stop offset="45%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#155e75" />
                  </linearGradient>
                  <clipPath id="sump-window">
                    <rect x="205" y="452" width="210" height="72" rx="14" />
                  </clipPath>
                  <filter id="soft-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="6" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* سایه */}
                <ellipse cx="310" cy="560" rx="210" ry="14" fill="black" opacity="0.5" />

                {/* پولی و تسمه */}
                <g transform="translate(118 330)">
                  <circle r="46" fill="url(#metal)" stroke="#475569" strokeWidth="3" />
                  <g className={running ? "cc-spin-slow" : ""} style={{ transformBox: "fill-box", transformOrigin: "center", animationDuration: "0.8s" }}>
                    {[0, 60, 120, 180, 240, 300].map((a) => (
                      <rect key={a} x="-3" y="-40" width="6" height="22" rx="3" fill="#64748b" transform={`rotate(${a})`} />
                    ))}
                  </g>
                  <circle r="10" fill="#94a3b8" />
                </g>
                <path d="M118 284 L190 262 M118 376 L190 420" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />

                {/* بدنه موتور */}
                <path d="M160 270 H470 L486 300 V440 L470 452 H160 L146 440 V300 Z" fill="url(#metal)" stroke="#334155" strokeWidth="3" />
                {/* سیلندرها (نمای برش‌خورده) */}
                {[0, 1, 2, 3].map((i) => (
                  <g key={i} transform={`translate(${192 + i * 68} 300)`}>
                    <rect width="50" height="120" rx="8" fill="#0b1020" stroke="#334155" />
                    <g className={running ? "cc-piston" : ""} style={{ animationDelay: `${(i % 2) * 0.25}s` }}>
                      <rect x="5" y="30" width="40" height="30" rx="5" fill="#94a3b8" />
                      <rect x="22" y="58" width="6" height="50" fill="#64748b" />
                    </g>
                    <rect width="50" height="14" rx="4" y="2" fill={running ? "#f97316" : "#1e293b"} opacity={running ? 0.85 : 1} filter={running ? "url(#soft-glow)" : undefined} />
                  </g>
                ))}

                {/* درپوش سوپاپ */}
                <rect x="170" y="212" width="290" height="62" rx="16" fill="url(#cover)" stroke="#991b1b" strokeWidth="2" />
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <rect key={i} x={196 + i * 24} y="226" width="10" height="34" rx="5" fill="#000" opacity="0.18" />
                ))}
                <text x="300" y="250" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fecaca" opacity="0.8" letterSpacing="2">
                  CARSCARE
                </text>
                {/* دهانه روغن */}
                <ellipse cx="395" cy="212" rx="22" ry="8" fill="#0b0f19" stroke="#7f1d1d" strokeWidth="2" />

                {/* کارتر با پنجره شیشه‌ای سطح روغن */}
                <path d="M180 450 H440 V505 Q440 540 405 540 H215 Q180 540 180 505 Z" fill="#121826" stroke="#334155" strokeWidth="3" />
                <g clipPath="url(#sump-window)">
                  <rect x="205" y="452" width="210" height="72" fill="#05070d" />
                  <g ref={oilRef} transform="translate(0 70)">
                    <rect x="200" y="462" width="220" height="80" fill="url(#oil)" />
                    <g className="cc-wave-svg">
                      <path
                        d="M200 462 q 13 -7 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 t 26 0 V 470 H 200 Z"
                        fill="#fde68a"
                        opacity="0.9"
                      />
                    </g>
                  </g>
                  {pouring && (
                    <g>
                      {[0, 1, 2].map((i) => (
                        <circle key={i} cx={385 + i * 10} cy="452" r="3" fill="#fbbf24" className="cc-drop" style={{ animationDelay: `${i * 0.25}s` }} />
                      ))}
                    </g>
                  )}
                </g>
                <rect x="205" y="452" width="210" height="72" rx="14" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
                <line x1="215" x2="235" y1="470" y2="470" stroke="#34d399" strokeWidth="2" />
                <line x1="215" x2="235" y1="512" y2="512" stroke="#f87171" strokeWidth="2" />
                <text x="242" y="474" fontSize="10" fill="#6ee7b7">MAX</text>
                <text x="242" y="516" fontSize="10" fill="#fca5a5">MIN</text>

                {/* چراغ وضعیت */}
                <g transform="translate(450 480)">
                  <circle r="16" fill={running ? "#10b981" : "#f59e0b"} filter="url(#soft-glow)" opacity="0.9" />
                  <text y="5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#05070d">
                    {running ? "✓" : "!"}
                  </text>
                </g>

                {/* جریان روغن */}
                <motion.g style={{ opacity: streamOpacity }}>
                  <line ref={s1} x1="395" x2="395" y1="122" y2="122" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
                  <line ref={s2} x1="395" x2="395" y1="122" y2="122" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 12">
                    <animate attributeName="stroke-dashoffset" from="0" to="-36" dur="0.35s" repeatCount="indefinite" />
                  </line>
                </motion.g>

                {/* درِ روغن */}
                <g ref={capRef} transform="translate(395 205)">
                  <rect x="-26" y="-18" width="52" height="22" rx="7" fill="#e5e7eb" stroke="#6b7280" strokeWidth="2" />
                  {[-16, -6, 4, 14].map((x) => (
                    <rect key={x} x={x} y="-15" width="4" height="16" rx="2" fill="#9ca3af" />
                  ))}
                </g>

                {/* بطری روغن (نوک دهانه در مبدأ مختصات) */}
                <g ref={bottleRef} transform="translate(560 -260)">
                  <rect x="-9" y="0" width="18" height="24" rx="4" fill="#0e7490" />
                  <rect x="-11" y="0" width="22" height="7" rx="3" fill="#164e63" />
                  <path d="M-12 24 L-40 52 V178 Q-40 190 -28 190 H40 Q52 190 52 178 V44 Q52 34 42 30 L12 24 Z" fill="url(#bottle)" stroke="#155e75" strokeWidth="2" />
                  <path d="M52 60 Q78 60 78 92 Q78 122 52 122" fill="none" stroke="#0e7490" strokeWidth="9" />
                  <rect x="-30" y="84" width="74" height="70" rx="8" fill="#0b1220" opacity="0.92" />
                  <text x="7" y="112" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fbbf24">
                    5W-30
                  </text>
                  <text x="7" y="132" textAnchor="middle" fontSize="9" fill="#a5f3fc">
                    SYNTHETIC
                  </text>
                  <rect x="-34" y="56" width="8" height="110" rx="4" fill="#fff" opacity="0.18" />
                </g>
              </svg>

              {/* گیج سطح روغن */}
              <div className="hidden w-14 shrink-0 flex-col items-center gap-2 pb-10 sm:flex">
                <motion.span className="font-mono text-sm font-black text-amber-300">{percent}</motion.span>
                <div className="relative h-56 w-4 overflow-hidden rounded-full border border-white/15 bg-white/5">
                  <motion.div
                    style={{ scaleY: dipScale, originY: 1 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-t from-amber-700 via-amber-400 to-yellow-200 shadow-[0_0_20px_rgba(245,158,11,0.7)]"
                  />
                </div>
                <span className="text-[10px] text-slate-400">سطح روغن</span>
              </div>
            </div>

            {/* اعلان پایانی */}
            <motion.div
              animate={running ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="absolute inset-x-0 -bottom-10 mx-auto flex w-fit origin-bottom scale-[0.85] items-center gap-3 sm:scale-100 lg:-bottom-4 rounded-2xl border border-emerald-400/30 bg-slate-900/85 px-4 py-3 shadow-[0_0_60px_-10px_rgba(16,185,129,0.6)] backdrop-blur-xl"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <BellRing className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">سرویس ثبت شد · موتور سالم</p>
                <p className="text-xs text-slate-400">یادآور بعدی: ۵٬۰۰۰ کیلومتر دیگر (حدود ۹۴ روز)</p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* نوار پیشرفت صحنه */}
        <div className="absolute bottom-6 left-1/2 h-1 w-40 -translate-x-1/2 overflow-hidden rounded-full bg-white/10">
          <motion.div style={{ scaleX: scrollYProgress, originX: 1 }} className="h-full bg-gradient-to-l from-amber-400 to-cyan-400" />
        </div>
      </div>
    </section>
  );
}
