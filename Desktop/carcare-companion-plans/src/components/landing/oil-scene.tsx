import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { BellRing, Droplets, Gauge, MessageSquareText } from "lucide-react";
import { toPersianDigits } from "@/lib/format";

/**
 * صحنه اسکرولی با عکس واقعی ریختن روغن در موتور (public/images/oil-pour.jpg، ۱۶۰۰×۱۰۶۷).
 * با اسکرول: دوربین روی جریان روغن زوم می‌کند، روغن براق جریان دارد، در قیف موج می‌زند،
 * سطح روغن پر می‌شود، چراغ هشدار خاموش می‌شود و در پایان پیام ثبت سرویس می‌آید.
 */
const PHOTO = "/images/oil-pour.jpg";
// مسیر جریان روغن در عکس (مختصات ۱۶۰۰×۱۰۶۷)
const SPOUT = { x: 822, y: 457 };
const FUNNEL = { x: 833, y: 714 };
const STREAM = `M${SPOUT.x} ${SPOUT.y} C ${SPOUT.x + 4} 500, ${FUNNEL.x - 1} 560, ${FUNNEL.x} ${FUNNEL.y}`;

const STEPS = [
  { icon: Droplets, title: "سرویس را ثبت کنید", text: "تاریخ، کیلومتر و هزینه؛ در چند ثانیه." },
  { icon: Gauge, title: "موعد بعدی محاسبه می‌شود", text: "از روی کارکرد روزانه شما." },
  { icon: MessageSquareText, title: "پیامک می‌گیرید", text: "قبل از موعد سرویس، بیمه و معاینه فنی." },
];

export function OilScene() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [full, setFull] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    setStep(v < 0.33 ? 0 : v < 0.7 ? 1 : 2);
    setFull(v > 0.8);
    setDone(v > 0.88);
  });

  // دوربین: از نمای باز به جریان روغن نزدیک می‌شود
  const zoom = useTransform(p, [0, 0.75, 1], [1, 1.45, 1.4]);
  const panX = useTransform(p, [0, 0.75], ["0%", "-3%"]);
  const panY = useTransform(p, [0, 0.75], ["0%", "-4%"]);
  const flow = useTransform(p, [0.05, 0.15, 0.82, 0.9], [0.25, 1, 1, 0.35]);
  const level = useTransform(p, [0.12, 0.82], [0, 1], { clamp: true });
  const percent = useTransform(level, (v) => `${toPersianDigits(Math.round(v * 100))}٪`);
  const sceneScale = useTransform(p, [0, 0.1], [0.92, 1]);
  const sceneOpacity = useTransform(p, [0, 0.06], [0.5, 1]);

  return (
    <section ref={ref} id="services" className="relative h-[320vh]" aria-label="نحوه کار مراقب خودرو">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-14 lg:pt-0">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
          {/* متن مراحل */}
          <div className="order-2 mt-6 lg:order-1 lg:mt-0">
            <p className="mb-3 text-xs font-semibold tracking-widest text-yellow-300">چطور کار می‌کند؟</p>
            <h2 className="text-xl font-black leading-tight text-white md:text-4xl">
              مثل یک <span className="cc-text-gradient">مکانیک شخصی</span> که هیچ‌چیز را فراموش نمی‌کند
            </h2>
            <ol className="mt-4 grid gap-2 md:mt-8 md:gap-4">
              {STEPS.map((s, i) => {
                const active = step === i;
                const passed = step > i;
                return (
                  <li
                    key={s.title}
                    className={`relative flex gap-4 rounded-2xl border p-3 transition-all duration-500 md:p-4 ${
                      active
                        ? "border-yellow-300/40 bg-white/[0.09] shadow-[0_10px_50px_-15px_rgba(250,204,21,0.55)]"
                        : "border-white/10 bg-white/[0.04] opacity-60"
                    }`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${
                        active ? "bg-yellow-400 text-slate-900" : passed ? "bg-blue-500/25 text-blue-200" : "bg-white/10 text-slate-300"
                      }`}
                    >
                      <s.icon className="size-5" />
                    </span>
                    <div>
                      <p className="font-bold text-white">{s.title}</p>
                      <p
                        className={`grid text-sm leading-7 text-slate-200 transition-all duration-500 ${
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

          {/* عکس ریختن روغن */}
          <motion.div style={{ scale: sceneScale, opacity: sceneOpacity }} className="relative order-1 lg:order-2">
            <div className="relative flex items-end gap-3">
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[28px] border border-white/10 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]">
                <motion.div
                  className="absolute inset-0"
                  style={{ scale: zoom, x: panX, y: panY, transformOrigin: "52% 52%" }}
                >
                  <img src={PHOTO} alt="ریختن روغن موتور در موتور خودرو" className="absolute inset-0 size-full object-cover" />
                  <svg viewBox="0 0 1600 1067" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
                    <defs>
                      <linearGradient id="oil-flow" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#7a4f00" />
                        <stop offset="0.45" stopColor="#e3b21a" />
                        <stop offset="0.6" stopColor="#fff1a6" />
                        <stop offset="1" stopColor="#8a5a00" />
                      </linearGradient>
                      <filter id="oil-glow" x="-50%" y="-10%" width="200%" height="120%">
                        <feGaussianBlur stdDeviation="2.5" result="b" />
                        <feMerge>
                          <feMergeNode in="b" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <motion.g style={{ opacity: flow }}>
                      {/* جریان براق روی جریان واقعی عکس */}
                      <path d={STREAM} stroke="url(#oil-flow)" strokeWidth="6" strokeOpacity="0.55" fill="none" strokeLinecap="round" filter="url(#oil-glow)" />
                      <path d={STREAM} stroke="#fff6c8" strokeWidth="2" strokeOpacity="0.9" fill="none" strokeLinecap="round" strokeDasharray="10 26">
                        <animate attributeName="stroke-dashoffset" from="0" to="-72" dur="0.45s" repeatCount="indefinite" />
                      </path>
                      <path d={STREAM} stroke="#ffd447" strokeWidth="1.2" strokeOpacity="0.8" fill="none" strokeDasharray="4 40" transform="translate(2 0)">
                        <animate attributeName="stroke-dashoffset" from="0" to="-88" dur="0.6s" repeatCount="indefinite" />
                      </path>
                      {/* موج روغن در قیف */}
                      {[0, 1, 2].map((i) => (
                        <ellipse key={i} cx={FUNNEL.x} cy={FUNNEL.y} rx="6" ry="2" fill="none" stroke="#f5c542" strokeWidth="2">
                          <animate attributeName="rx" values="5;58" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                          <animate attributeName="ry" values="1.6;13" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                          <animate attributeName="stroke-opacity" values="0.9;0" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                        </ellipse>
                      ))}
                      <ellipse cx={FUNNEL.x} cy={FUNNEL.y} rx="9" ry="3" fill="#ffd447" opacity="0.7" filter="url(#oil-glow)">
                        <animate attributeName="opacity" values="0.5;0.9;0.5" dur="0.7s" repeatCount="indefinite" />
                      </ellipse>
                    </motion.g>
                  </svg>
                </motion.div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1f2b45]/50 via-transparent to-transparent" />

                {/* چراغ هشدار روغن */}
                <div className="absolute left-3 top-3 flex items-center gap-2 rounded-2xl border border-white/15 bg-black/50 px-3 py-2 backdrop-blur-md">
                  <svg viewBox="0 0 48 24" className={`h-5 w-10 transition-all duration-500 ${full ? "opacity-30" : "drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]"}`}>
                    <path d="M6 14 h18 l9 -6 h7 l-15 12 h-19 z" fill={full ? "#9ca3af" : "#ef4444"} />
                    <rect x="11" y="8" width="7" height="6" fill={full ? "#9ca3af" : "#ef4444"} />
                    <path d="M43 13 q2 3 0 5 q-2 -2 0 -5z" fill={full ? "#9ca3af" : "#ef4444"} />
                  </svg>
                  <span className={`text-[11px] font-medium ${full ? "text-emerald-300" : "text-rose-300"}`}>
                    {full ? "روغن کافی است" : "سطح روغن پایین"}
                  </span>
                </div>
              </div>

              {/* گیج سطح روغن */}
              <div className="hidden w-12 shrink-0 flex-col items-center gap-2 pb-4 sm:flex">
                <motion.span className="font-display tabular-nums text-sm font-black text-yellow-200">{percent}</motion.span>
                <div className="relative h-52 w-4 overflow-hidden rounded-full border border-white/20 bg-black/25 shadow-inner">
                  <motion.div
                    style={{ scaleY: level, originY: 1 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-t from-yellow-700 via-yellow-400 to-yellow-100 shadow-[0_0_18px_rgba(250,204,21,0.6)]"
                  />
                </div>
                <span className="text-[10px] text-slate-300">روغن</span>
              </div>
            </div>

            {/* پیام پایانی */}
            <motion.div
              animate={done ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="absolute inset-x-0 -bottom-8 mx-auto flex w-fit items-center gap-3 rounded-2xl border border-yellow-300/30 bg-[#22304d]/95 px-4 py-3 shadow-[0_20px_60px_-15px_rgba(250,204,21,0.45)] backdrop-blur-xl"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-yellow-400 text-slate-900">
                <BellRing className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">سرویس روغن ثبت شد</p>
                <p className="text-xs text-slate-300">یادآور بعدی: ۵٬۰۰۰ کیلومتر دیگر</p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        <div className="absolute bottom-6 left-1/2 h-1 w-40 -translate-x-1/2 overflow-hidden rounded-full bg-white/15">
          <motion.div style={{ scaleX: scrollYProgress, originX: 1 }} className="h-full bg-gradient-to-l from-yellow-400 to-blue-400" />
        </div>
      </div>
    </section>
  );
}
