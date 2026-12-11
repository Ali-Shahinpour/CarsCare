import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { BellRing } from "lucide-react";
import { toPersianDigits } from "@/lib/format";

/**
 * صحنه اسکرولی با عکس واقعی ریختن روغن (public/images/oil-pour.jpg، ۱۶۰۰×۱۰۶۷).
 * با اسکرول دوربین روی جریان روغن زوم می‌کند، روغن براق جریان دارد و در قیف موج می‌زند.
 */
const PHOTO = "/images/oil-pour.jpg";
const SPOUT = { x: 822, y: 457 };
const FUNNEL = { x: 833, y: 714 };
const STREAM = `M${SPOUT.x} ${SPOUT.y} C ${SPOUT.x + 4} 500, ${FUNNEL.x - 1} 560, ${FUNNEL.x} ${FUNNEL.y}`;

const STEPS = [
  { title: "سرویس را ثبت کنید", text: "تاریخ، کیلومتر و هزینه؛ در چند ثانیه." },
  { title: "موعد بعدی محاسبه می‌شود", text: "از روی کارکرد روزانه خودروی شما." },
  { title: "پیامک یادآوری می‌گیرید", text: "قبل از موعد سرویس، بیمه و معاینه فنی." },
];

export function OilScene() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    setStep(v < 0.33 ? 0 : v < 0.7 ? 1 : 2);
    setDone(v > 0.88);
  });

  const zoom = useTransform(p, [0, 0.75, 1], [1, 1.45, 1.4]);
  const panX = useTransform(p, [0, 0.75], ["0%", "-3%"]);
  const panY = useTransform(p, [0, 0.75], ["0%", "-4%"]);
  const flow = useTransform(p, [0.05, 0.15, 0.82, 0.9], [0.3, 1, 1, 0.4]);

  return (
    <section ref={ref} id="services" className="relative h-[300vh] bg-white" aria-label="نحوه کار مراقب خودرو">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-5 pt-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pt-0">
          <div className="order-2 lg:order-1">
            <h2 className="text-2xl font-black leading-[1.5] text-[#13213c] md:text-4xl md:leading-[1.45]">
              مراقب خودرو، مثل یک مکانیک شخصی همیشه مراقب خودروتونه
            </h2>
            <ol className="mt-8 border-r-2 border-slate-200">
              {STEPS.map((s, i) => {
                const active = step === i;
                return (
                  <li key={s.title} className="relative py-3 pr-6">
                    <span
                      className={`absolute -right-[7px] top-[1.15rem] size-3 rounded-full transition-colors duration-500 ${
                        active ? "bg-yellow-400 ring-4 ring-yellow-100" : step > i ? "bg-[#13213c]" : "bg-slate-300"
                      }`}
                    />
                    <p className={`text-lg font-bold transition-colors duration-500 ${active ? "text-[#13213c]" : "text-slate-400"}`}>
                      {toPersianDigits(i + 1)}. {s.title}
                    </p>
                    <p
                      className={`grid text-sm leading-7 text-slate-600 transition-all duration-500 ${
                        active ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <span className="overflow-hidden">{s.text}</span>
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="relative order-1 lg:order-2">
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl shadow-[0_30px_70px_-30px_rgba(15,26,48,0.55)]">
              <motion.div className="absolute inset-0" style={{ scale: zoom, x: panX, y: panY, transformOrigin: "52% 52%" }}>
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
                    <path d={STREAM} stroke="url(#oil-flow)" strokeWidth="6" strokeOpacity="0.55" fill="none" strokeLinecap="round" filter="url(#oil-glow)" />
                    <path d={STREAM} stroke="#fff6c8" strokeWidth="2" strokeOpacity="0.9" fill="none" strokeLinecap="round" strokeDasharray="10 26">
                      <animate attributeName="stroke-dashoffset" from="0" to="-72" dur="0.45s" repeatCount="indefinite" />
                    </path>
                    {[0, 1, 2].map((i) => (
                      <ellipse key={i} cx={FUNNEL.x} cy={FUNNEL.y} rx="6" ry="2" fill="none" stroke="#f5c542" strokeWidth="2">
                        <animate attributeName="rx" values="5;58" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                        <animate attributeName="ry" values="1.6;13" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                        <animate attributeName="stroke-opacity" values="0.9;0" dur="1.5s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                      </ellipse>
                    ))}
                  </motion.g>
                </svg>
              </motion.div>
            </div>

            <motion.div
              animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="absolute -bottom-6 right-6 flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-[0_15px_40px_-15px_rgba(15,26,48,0.45)]"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-yellow-400 text-[#13213c]">
                <BellRing className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#13213c]">سرویس روغن ثبت شد</p>
                <p className="text-xs text-slate-500">یادآور بعدی: ۵٬۰۰۰ کیلومتر دیگر</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
