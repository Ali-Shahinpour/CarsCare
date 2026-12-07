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
import { ArtDefs, Dipstick, OilCap, OilJug, RealisticEngine } from "./realistic-art";

/** یک attribute از المان SVG را به یک MotionValue وصل می‌کند (مستقل از نسخه framer-motion) */
function useAttr<T extends Element>(ref: RefObject<T | null>, attr: string, value: MotionValue<string>) {
  useEffect(() => {
    ref.current?.setAttribute(attr, value.get());
  }, [ref, attr, value]);
  useMotionValueEvent(value, "change", (v) => ref.current?.setAttribute(attr, v));
}

/** اگر عکس واقعی در public وجود داشت true می‌شود */
function usePhoto(src: string) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setOk(img.naturalWidth > 0);
    img.src = src;
  }, [src]);
  return ok;
}

// محل دهانه روغن روی موتور (در صورت استفاده از عکس واقعی، عکس را طوری برش دهید که دهانه همین‌جا باشد)
const FILL_X = 372;
const FILL_Y = 192;

const STEPS = [
  {
    icon: Droplets,
    title: "هر سرویس را در چند ثانیه ثبت کنید",
    text: "تعویض روغن، فیلتر، لنت یا تسمه تایم را با تاریخ شمسی، کیلومتر و هزینه ثبت کنید. تاریخچه کامل همیشه همراه شماست.",
  },
  {
    icon: Gauge,
    title: "کارکرد شما خودکار تخمین زده می‌شود",
    text: "از روی دو سرویس آخر، میانگین کارکرد روزانه محاسبه می‌شود تا بدانید دقیقاً کی به موعد بعدی می‌رسید.",
  },
  {
    icon: MessageSquareText,
    title: "قبل از موعد، پیامک می‌گیرید",
    text: "سه روز مانده به سررسید بیمه و معاینه فنی، یا حدود ۵۰۰ کیلومتر مانده به سرویس بعدی، پیامک یادآور برایتان ارسال می‌شود.",
  },
];

/**
 * صحنه اسکرولی: گالن روغن می‌آید، درِ روغن باز می‌شود، روغن ریخته می‌شود و سطح گالن پایین می‌رود،
 * چراغ فشار روغن خاموش می‌شود، گیج روغن بیرون کشیده می‌شود و موتور روشن می‌شود.
 */
export function OilScene() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  const enginePhoto = usePhoto("/images/scene/engine.png");
  const jugPhoto = usePhoto("/images/scene/oil-jug.png");

  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [full, setFull] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    setStep(v < 0.33 ? 0 : v < 0.7 ? 1 : 2);
    setRunning(v > 0.9);
    setFull(v > 0.78);
    setPouring(v > 0.27 && v < 0.76);
  });

  // گالن: ورود ← کج شدن ← ریختن ← برگشت و خروج
  const bx = useTransform(p, [0, 0.12, 0.22, 0.78, 0.88, 1], [600, 470, FILL_X, FILL_X, 470, 640]);
  const by = useTransform(p, [0, 0.12, 0.22, 0.78, 0.88, 1], [-300, -10, FILL_Y - 86, FILL_Y - 86, -10, -300]);
  const br = useTransform(p, [0, 0.12, 0.24, 0.76, 0.88], [0, -8, -124, -124, 0]);
  const jugT = useTransform([bx, by, br], (v: number[]) => `translate(${v[0]} ${v[1]}) rotate(${v[2]})`);

  // سطح روغن داخل گالن (نوار شفاف کنار گالن) پایین می‌رود
  const jugLevel = useTransform(p, [0.27, 0.76], [0, 1], { clamp: true });
  const jugY = useTransform(jugLevel, (v) => String(80 + v * 118));
  const jugH = useTransform(jugLevel, (v) => String(140 - v * 118));

  // درِ روغن: پیچیده و برداشته می‌شود
  const cr = useTransform(p, [0.05, 0.14, 0.84, 0.9], [0, -30, -30, 0]);
  const cy = useTransform(p, [0.05, 0.14, 0.84, 0.9], [FILL_Y, FILL_Y - 34, FILL_Y - 34, FILL_Y]);
  const cx = useTransform(p, [0.1, 0.17, 0.82, 0.88], [FILL_X, FILL_X + 70, FILL_X + 70, FILL_X]);
  const capT = useTransform([cx, cy, cr], (v: number[]) => `translate(${v[0]} ${v[1]}) rotate(${v[2]})`);

  // جریان روغن (بخشی از مسیر که دیده می‌شود: از start تا end)
  const sStart = useTransform(p, [0.72, 0.77], [0, 1], { clamp: true });
  const sEnd = useTransform(p, [0.22, 0.27], [0, 1], { clamp: true });
  const dash = useTransform([sStart, sEnd], (v: number[]) => `${Math.max(0, (v[1] ?? 0) - (v[0] ?? 0))} 2`);
  const dashOffset = useTransform(sStart, (v) => String(-v));

  // سطح روغن موتور + گیج روغن
  const level = useTransform(p, [0.28, 0.78], [0, 1], { clamp: true });
  const percent = useTransform(level, (v) => `${toPersianDigits(Math.round(v * 100))}٪`);
  const dipPull = useTransform(p, [0.86, 0.93], [0, 1], { clamp: true });
  const dipT = useTransform(dipPull, (v) => `translate(214 ${300 - v * 112})`);
  const dipLabelOpacity = useTransform(p, [0.92, 0.95], [0, 1]);

  const jugRef = useRef<SVGGElement>(null);
  const jugLevelRef = useRef<SVGRectElement>(null);
  const capRef = useRef<SVGGElement>(null);
  const s1 = useRef<SVGPathElement>(null);
  const s2 = useRef<SVGPathElement>(null);
  const s3 = useRef<SVGPathElement>(null);
  const dipRef = useRef<SVGGElement>(null);
  useAttr(jugRef, "transform", jugT);
  useAttr(jugLevelRef, "y", jugY);
  useAttr(jugLevelRef, "height", jugH);
  useAttr(capRef, "transform", capT);
  for (const r of [s1, s2, s3]) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAttr(r, "stroke-dasharray", dash);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAttr(r, "stroke-dashoffset", dashOffset);
  }
  useAttr(dipRef, "transform", dipT);

  const sceneScale = useTransform(p, [0, 0.1], [0.88, 1]);
  const sceneOpacity = useTransform(p, [0, 0.06], [0.4, 1]);
  const stream = `M${FILL_X} ${FILL_Y - 84} C ${FILL_X - 3} ${FILL_Y - 50}, ${FILL_X + 2} ${FILL_Y - 24}, ${FILL_X} ${FILL_Y + 2}`;

  return (
    <section ref={ref} id="services" className="relative h-[340vh]" aria-label="نحوه کار مراقب خودرو">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-14 lg:pt-0">
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 bg-[radial-gradient(circle_at_30%_55%,oklch(0.75_0.12_70/0.22),transparent_55%)] ${running ? "opacity-40" : "opacity-100"}`}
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
                        ? "border-amber-300/40 bg-white/[0.09] shadow-[0_10px_50px_-15px_rgba(245,158,11,0.55)]"
                        : "border-white/10 bg-white/[0.04] opacity-60"
                    }`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${
                        active ? "bg-amber-400 text-zinc-900" : done ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-slate-300"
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

          {/* صحنه موتور */}
          <motion.div style={{ scale: sceneScale, opacity: sceneOpacity }} className="relative order-1 lg:order-2">
            <div className="relative mx-auto flex max-w-[320px] items-end gap-3 sm:max-w-[500px] lg:max-w-[620px]">
              <svg viewBox="30 -30 560 610" className="w-full overflow-visible" role="img" aria-label="ریختن روغن موتور در موتور خودرو">
                <ArtDefs />

                {enginePhoto ? (
                  <image href="/images/scene/engine.png" x="90" y="160" width="460" height="420" preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <RealisticEngine running={running} />
                )}

                {/* دهانه روغن */}
                {!enginePhoto && (
                  <g>
                    <ellipse cx={FILL_X} cy={FILL_Y + 2} rx="20" ry="7" fill="#08090b" />
                    <ellipse cx={FILL_X} cy={FILL_Y + 1} rx="20" ry="7" fill="none" stroke="#6b7078" strokeWidth="2" />
                  </g>
                )}

                {/* گیج روغن: در انتها بیرون کشیده می‌شود و روغن روی علامت MAX دیده می‌شود */}
                {!enginePhoto && (
                  <>
                    <clipPath id="dip-clip">
                      <rect x="150" y="0" width="140" height="302" />
                    </clipPath>
                    <g clipPath="url(#dip-clip)">
                      <g ref={dipRef} transform="translate(214 300)">
                        <Dipstick />
                      </g>
                    </g>
                    <motion.g style={{ opacity: dipLabelOpacity }}>
                      <path d="M222 268 L262 250 H330" stroke="#34d399" strokeWidth="1.5" fill="none" />
                      <rect x="262" y="232" width="112" height="22" rx="11" fill="#0f2a22" stroke="#34d399" strokeOpacity="0.6" />
                      <text x="318" y="247" textAnchor="middle" fontSize="11" fill="#6ee7b7">
                        سطح روغن: MAX ✓
                      </text>
                    </motion.g>
                  </>
                )}

                {/* جریان روغن براق */}
                <g>
                  <path ref={s1} d={stream} pathLength={1} stroke="url(#oil-liquid)" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray="0 2" filter="url(#glow-amber)" />
                  <path ref={s2} d={stream} pathLength={1} stroke="#ffe7a3" strokeOpacity="0.85" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeDasharray="0 2" transform="translate(-2 0)" />
                  <path ref={s3} d={stream} pathLength={1} stroke="#8a4b00" strokeOpacity="0.5" strokeWidth="1.5" fill="none" strokeDasharray="0 2" transform="translate(3 0)" />
                </g>
                {pouring && (
                  <g>
                    <ellipse cx={FILL_X} cy={FILL_Y + 1} rx="9" ry="3" fill="#ffcf5a" opacity="0.9" filter="url(#glow-amber)" />
                    {[0, 1, 2].map((i) => (
                      <circle
                        key={i}
                        cx={FILL_X - 8 + i * 8}
                        cy={FILL_Y - 2}
                        r="1.8"
                        fill="#ffd36b"
                        className="cc-splash"
                        style={{ animationDelay: `${i * 0.18}s`, ["--dx" as string]: `${(i - 1) * 10}px` }}
                      />
                    ))}
                  </g>
                )}

                {/* درِ روغن */}
                {!enginePhoto && (
                  <g ref={capRef} transform={`translate(${FILL_X} ${FILL_Y})`}>
                    <OilCap />
                  </g>
                )}

                {/* گالن روغن */}
                <g ref={jugRef} transform="translate(600 -300)">
                  {jugPhoto ? (
                    <image href="/images/scene/oil-jug.png" x="-55" y="-6" width="140" height="240" preserveAspectRatio="xMidYMin meet" />
                  ) : (
                    <OilJug levelRef={jugLevelRef} />
                  )}
                </g>
              </svg>

              {/* گیج سطح روغن */}
              <div className="hidden w-14 shrink-0 flex-col items-center gap-2 pb-12 sm:flex">
                <motion.span className="font-mono text-sm font-black text-amber-200">{percent}</motion.span>
                <div className="relative h-56 w-4 overflow-hidden rounded-full border border-white/20 bg-black/25 shadow-inner">
                  <motion.div
                    style={{ scaleY: level, originY: 1 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-t from-amber-800 via-amber-500 to-yellow-200 shadow-[0_0_18px_rgba(245,158,11,0.6)]"
                  />
                  <span className="absolute inset-x-0 top-[8%] h-px bg-emerald-300/80" />
                  <span className="absolute inset-x-0 bottom-[12%] h-px bg-rose-300/80" />
                </div>
                <span className="text-[10px] text-slate-300">سطح روغن</span>
              </div>

              {/* چراغ هشدار فشار روغن پشت آمپر */}
              <div className="absolute left-0 top-0 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/45 px-3 py-2 backdrop-blur-md">
                <svg viewBox="0 0 48 24" className={`h-5 w-10 transition-all duration-500 ${full ? "opacity-25" : "drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]"}`}>
                  <path d="M6 14 h18 l9 -6 h7 l-15 12 h-19 z" fill={full ? "#6b7280" : "#ef4444"} />
                  <rect x="11" y="8" width="7" height="6" fill={full ? "#6b7280" : "#ef4444"} />
                  <path d="M43 13 q2 3 0 5 q-2 -2 0 -5z" fill={full ? "#6b7280" : "#ef4444"} />
                </svg>
                <span className={`text-[11px] font-medium ${full ? "text-emerald-300" : "text-rose-300"}`}>
                  {full ? "فشار روغن نرمال" : "سطح روغن پایین"}
                </span>
              </div>
            </div>

            {/* اعلان پایانی */}
            <motion.div
              animate={running ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="absolute inset-x-0 -bottom-10 mx-auto flex w-fit origin-bottom scale-[0.85] items-center gap-3 rounded-2xl border border-emerald-400/30 bg-[#2f343c]/95 px-4 py-3 shadow-[0_20px_60px_-15px_rgba(16,185,129,0.55)] backdrop-blur-xl sm:scale-100 lg:-bottom-6"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <BellRing className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">سرویس روغن ثبت شد</p>
                <p className="text-xs text-slate-300">یادآور بعدی: ۵٬۰۰۰ کیلومتر دیگر (حدود ۹۴ روز با کارکرد فعلی)</p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* نوار پیشرفت صحنه */}
        <div className="absolute bottom-6 left-1/2 h-1 w-40 -translate-x-1/2 overflow-hidden rounded-full bg-white/15">
          <motion.div style={{ scaleX: scrollYProgress, originX: 1 }} className="h-full bg-gradient-to-l from-amber-400 to-cyan-400" />
        </div>
      </div>
    </section>
  );
}
