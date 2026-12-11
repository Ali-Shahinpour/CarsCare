import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  BellRing,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Droplets,
  Gauge,
  LayoutDashboard,
  MessageSquareText,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon,
  Link2,
  PackagePlus,
  Disc3,
  BatteryCharging,
  Store,
  ExternalLink,
} from "lucide-react";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { CarWashPhoto } from "./car-wash-photo";

/* ---------------- نوار پیشرفت اسکرول ---------------- */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return (
    <motion.div
      style={{ scaleX, originX: 1 }}
      className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-gradient-to-l from-blue-400 via-blue-400 to-yellow-400 shadow-[0_0_12px_rgba(59,130,246,0.8)]"
    />
  );
}

/* ---------------- نوار متحرک سرویس‌ها ---------------- */
const MARQUEE = [
  "تعویض روغن موتور",
  "بیمه شخص ثالث",
  "معاینه فنی",
  "تسمه تایم",
  "لنت ترمز",
  "فیلتر هوا",
  "باتری",
  "ضدیخ",
  "لاستیک و بالانس",
  "بیمه بدنه",
  "شمع و کوئل",
  "روغن گیربکس",
];
export function ServiceMarquee() {
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div className="relative overflow-hidden border-y border-white/5 bg-white/[0.05] py-5 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="cc-marquee flex w-max gap-10">
        {items.map((t, i) => (
          <span key={i} className="flex items-center gap-3 whitespace-nowrap text-sm font-medium text-slate-300">
            <Sparkles className="size-3.5 text-yellow-300/70" />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- عنوان بخش با ظاهر شدن ---------------- */
export function SectionTitle({ kicker, title, text }: { kicker: string; title: ReactNode; text?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto mb-12 max-w-2xl text-center"
    >
      <p className="mb-3 text-xs font-semibold tracking-widest text-blue-300">{kicker}</p>
      <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-sm leading-7 text-slate-300 md:text-base">{text}</p>}
    </motion.div>
  );
}

/* ---------------- کارت‌های امکانات با نورافکن و تیلت سه‌بعدی ---------------- */
type Feature = { icon: LucideIcon; title: string; text: string; tone: string };
const FEATURES: Feature[] = [
  { icon: Car, title: "همه خودروها", text: "مشخصات و کیلومتر همه خودروهایتان در یک جا.", tone: "from-blue-400/25" },
  { icon: Wrench, title: "تاریخچه سرویس", text: "هر سرویس با تاریخ، کیلومتر و هزینه.", tone: "from-blue-400/25" },
  { icon: Gauge, title: "تخمین کارکرد", text: "از دو سرویس آخر، موعد بعدی را پیش‌بینی می‌کنیم.", tone: "from-yellow-400/25" },
  { icon: MessageSquareText, title: "پیامک یادآور", text: "قبل از سررسید سرویس، بیمه و معاینه فنی.", tone: "from-emerald-400/25" },
  { icon: ShieldCheck, title: "مدارک خودرو", text: "عکس بیمه‌نامه و معاینه فنی، همیشه همراه شما.", tone: "from-blue-400/25" },
  { icon: Receipt, title: "هزینه‌ها", text: "بدانید نگهداری هر خودرو چقدر خرج دارد.", tone: "from-rose-400/25" },
];

export function FeatureGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((f, i) => (
        <FeatureCard key={f.title} feature={f} index={i} />
      ))}
    </div>
  );
}

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const bg = useMotionTemplate`radial-gradient(380px circle at ${mx}% ${my}%, rgba(59,130,246,0.16), transparent 45%)`;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ delay: (index % 3) * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        mx.set(px * 100);
        my.set(py * 100);
        rx.set((0.5 - py) * 10);
        ry.set((px - 0.5) * 12);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl transition-colors hover:border-white/20"
    >
      <motion.div style={{ background: bg }} className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className={`absolute -left-16 -top-16 size-40 rounded-full bg-gradient-to-br ${feature.tone} to-transparent blur-2xl transition-transform duration-700 group-hover:scale-150`} />
      <span className="relative flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
        <feature.icon className="size-6" />
      </span>
      <h3 className="relative mt-5 text-lg font-bold text-white">{feature.title}</h3>
      <p className="relative mt-2 text-sm leading-7 text-slate-300">{feature.text}</p>
    </motion.div>
  );
}

/* ---------------- مسیر جاده: ماشین با اسکرول حرکت می‌کند ---------------- */
const MILESTONES: { km: number; icon: LucideIcon; title: string; text: string; color: string; image?: string }[] = [
  { km: 0, icon: Car, title: "ثبت خودرو", text: "مشخصات و کیلومتر فعلی؛ کمتر از یک دقیقه.", color: "text-blue-300" },
  { km: 4500, icon: MessageSquareText, title: "تعویض روغن", text: "۵۰۰ کیلومتر مانده به موعد، پیامک می‌گیرید.", color: "text-yellow-300" },
  { km: 12000, icon: ShieldCheck, title: "بیمه ثالث", text: "سه روز مانده به سررسید، پیامک تمدید.", color: "text-emerald-300" },
  { km: 30000, icon: ClipboardCheck, title: "معاینه فنی", text: "پیامک یادآور با لینک نزدیک‌ترین مراکز در نشان.", color: "text-blue-300", image: "/images/inspection-center.jpg" },
  { km: 60000, icon: Cog, title: "تسمه تایم", text: "گران‌ترین سرویس را هم فراموش نمی‌کنید.", color: "text-rose-300" },
];

export function RoadJourney() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const carTop = useTransform(p, [0, 1], ["0%", "100%"]);
  const odo = useTransform(p, (v) => formatNumber(Math.round(Math.min(Math.max(v, 0), 1) * 60000)));

  return (
    <div ref={ref} className="relative mx-auto max-w-4xl">
      {/* کیلومترشمار شناور */}
      <div className="sticky top-24 z-20 mx-auto mb-10 flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-[#26334f]/85 px-5 py-3 font-display tabular-nums shadow-[0_0_40px_-10px_rgba(59,130,246,0.6)] backdrop-blur-xl">
        <Gauge className="size-5 text-blue-300" />
        <motion.span className="min-w-20 text-center text-xl font-black text-white">{odo}</motion.span>
        <span className="text-xs text-slate-300">کیلومتر</span>
      </div>

      <div className="relative">
        {/* جاده */}
        <div className="absolute inset-y-0 right-6 w-3 rounded-full bg-slate-800 md:right-1/2 md:translate-x-1/2">
          <div className="absolute inset-x-[5px] inset-y-0 bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,0.35)_0_14px,transparent_14px_28px)]" />
          <motion.div style={{ scaleY: p, originY: 0 }} className="absolute inset-0 rounded-full bg-gradient-to-b from-blue-400 via-blue-400 to-yellow-400 shadow-[0_0_20px_rgba(59,130,246,0.7)]" />
          <motion.div style={{ top: carTop }} className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-blue-300/50 bg-[#24314d] text-blue-300 shadow-[0_0_30px_rgba(59,130,246,0.8)]">
              <Car className="size-6" />
            </span>
          </motion.div>
        </div>

        <ul className="grid gap-14 py-4">
          {MILESTONES.map((m, i) => (
            <motion.li
              key={m.km}
              initial={{ opacity: 0, x: i % 2 ? -60 : 60, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              viewport={{ once: false, margin: "-35% 0px -35% 0px" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className={`relative pr-16 md:w-1/2 ${i % 2 ? "md:mr-auto md:pl-0 md:pr-14" : "md:pl-14 md:pr-0"}`}
            >
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl">
                {m.image && (
                  <img src={m.image} alt={m.title} loading="lazy" className="h-36 w-full object-cover opacity-90" />
                )}
                <div className="p-5">
                <div className="flex items-center gap-3">
                  <m.icon className={`size-5 ${m.color}`} />
                  <span className="rounded-full bg-white/5 px-2.5 py-0.5 font-display tabular-nums text-[11px] text-slate-300">
                    {m.km === 0 ? "شروع" : `${formatNumber(m.km)} کیلومتر`}
                  </span>
                </div>
                <h3 className="mt-3 font-bold text-white">{m.title}</h3>
                <p className="mt-1 text-sm leading-7 text-slate-300">{m.text}</p>
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------------- پیش‌نمایش داشبورد که سه‌بعدی سر جایش می‌نشیند ---------------- */
export function DashboardPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [38, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.82, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [80, 0]);
  const glow = useTransform(scrollYProgress, [0.5, 1], [0, 1]);
  const inView = useInView(ref, { once: true, margin: "-25%" });

  const bars = [42, 68, 35, 80, 55, 92, 60, 74, 48, 88, 66, 95];
  return (
    <div ref={ref} className="[perspective:1600px]">
      <motion.div style={{ rotateX, scale, y }} className="relative mx-auto max-w-5xl origin-bottom">
        <motion.div style={{ opacity: glow }} className="absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.25),transparent_65%)] blur-2xl" />
        <div className="cc-glow-border overflow-hidden rounded-[28px] border border-white/10 bg-[#24314d]/95 shadow-2xl backdrop-blur-2xl">
          {/* نوار بالا */}
          <div className="flex items-center gap-2 border-b border-white/5 px-5 py-3">
            <span className="size-3 rounded-full bg-rose-400/80" />
            <span className="size-3 rounded-full bg-yellow-400/80" />
            <span className="size-3 rounded-full bg-emerald-400/80" />
            <span className="mx-auto flex items-center gap-2 rounded-lg bg-white/5 px-4 py-1 text-[11px] text-slate-300">
              <LayoutDashboard className="size-3.5" /> carscare.ir/dashboard
            </span>
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-[1fr_1fr_1fr_1fr] md:p-6">
            <StatTile icon={Car} label="خودروها" value={3} tone="text-blue-300" start={inView} />
            <StatTile icon={Wrench} label="سرویس‌های ثبت‌شده" value={47} tone="text-blue-300" start={inView} />
            <StatTile icon={BellRing} label="یادآور فعال" value={9} tone="text-yellow-300" start={inView} />
            <StatTile icon={Receipt} label="هزینه امسال (میلیون تومان)" value={38} tone="text-emerald-300" start={inView} />

            <div className="rounded-2xl border border-white/5 bg-white/[0.06] p-4 md:col-span-3">
              <div className="mb-4 flex items-center justify-between text-xs text-slate-300">
                <span className="font-semibold text-slate-200">هزینه نگهداری ماهانه</span>
                <span>۱۴۰۵</span>
              </div>
              <div className="flex h-40 items-end gap-2">
                {bars.map((h, i) => (
                  <motion.div
                    key={i}
                    initial={{ height: 0 }}
                    animate={inView ? { height: `${h}%` } : { height: 0 }}
                    transition={{ delay: 0.3 + i * 0.06, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="flex-1 rounded-t-lg bg-gradient-to-t from-blue-600/40 to-blue-300 shadow-[0_0_14px_rgba(59,130,246,0.35)]"
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-2 rounded-2xl border border-white/5 bg-white/[0.06] p-4">
              <span className="text-xs font-semibold text-slate-200">سررسیدهای نزدیک</span>
              {[
                { icon: Droplets, t: "تعویض روغن", d: "۴۲۰ کیلومتر", c: "text-yellow-300" },
                { icon: ShieldCheck, t: "بیمه ثالث", d: "۱۲ روز", c: "text-emerald-300" },
                { icon: ClipboardCheck, t: "معاینه فنی", d: "۴۰ روز", c: "text-blue-300" },
              ].map((r, i) => (
                <motion.div
                  key={r.t}
                  initial={{ opacity: 0, x: -20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.8 + i * 0.15 }}
                  className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-xs"
                >
                  <r.icon className={`size-4 ${r.c}`} />
                  <span className="flex-1 text-slate-200">{r.t}</span>
                  <span className="text-slate-300">{r.d}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* پیامک شناور */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6, y: 30 }}
          animate={inView ? { opacity: 1, scale: 1, y: 0 } : {}}
          transition={{ delay: 1.4, type: "spring", stiffness: 180, damping: 14 }}
          className="absolute -bottom-8 -left-2 hidden w-64 rounded-2xl border border-white/10 bg-[#2c3a5c]/95 p-3 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:block md:-left-8"
        >
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <MessageSquareText className="size-4 text-emerald-300" /> پیامک · همین الان
          </div>
          <p className="mt-1.5 text-xs leading-6 text-slate-100">
            مراقب خودرو: موعد «تعویض روغن» پژو ۲۰۷ نزدیک است؛ حدود ۴۲۰ کیلومتر مانده.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
  start,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: string;
  start: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.06] p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-300">{label}</span>
        <Icon className={`size-4 ${tone}`} />
      </div>
      <p className="mt-3 font-display tabular-nums text-3xl font-black text-white">
        <CountUp to={value} start={start} />
      </p>
    </div>
  );
}

/* ---------------- شمارنده ---------------- */
export function CountUp({ to, start = true, duration = 1.6, suffix = "" }: { to: number; start?: boolean; duration?: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    const c = animate(0, to, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setVal(v) });
    return () => c.stop();
  }, [start, to, duration]);
  return (
    <>
      {toPersianDigits(Math.round(val).toLocaleString("en-US").replace(/,/g, "٬"))}
      {suffix}
    </>
  );
}

export function StatsBand() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20%" });
  const stats = [
    { to: 30, suffix: "+", label: "نوع سرویس آماده" },
    { to: 3, suffix: " روز", label: "پیامک قبل از سررسید" },
    { to: 100, suffix: "٪", label: "فارسی و شمسی" },
    { to: 24, suffix: "/۷", label: "دسترسی از هر دستگاه" },
  ];
  return (
    <div ref={ref} className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: i * 0.1, duration: 0.6 }}
          className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 text-center"
        >
          <p className="cc-text-gradient font-display tabular-nums text-4xl font-black">
            <CountUp to={s.to} start={inView} suffix={s.suffix} />
          </p>
          <p className="mt-2 text-xs text-slate-300">{s.label}</p>
        </motion.div>
      ))}
    </div>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2 text-sm text-slate-300">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-2">
          <CheckCircle2 className="size-4 text-emerald-400" /> {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- بنر ارزش فروش (عکس واقعی با پارالاکس) ---------------- */
export function ResaleBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.18, 1]);
  const x = useTransform(scrollYProgress, [0, 1], ["-6%", "4%"]);
  const cardY = useTransform(scrollYProgress, [0, 1], [60, -40]);
  return (
    <div ref={ref} className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-white/10">
      <div className="relative h-[460px] md:h-[520px]">
        <motion.img
          src="/images/mercedes-black.jpg"
          alt="خودروی سواری مشکی"
          loading="lazy"
          style={{ scale, x }}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#1f2b45] via-[#1f2b45]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f2b45]/80 via-transparent to-transparent" />
        <motion.div style={{ y: cardY }} className="absolute inset-y-0 right-0 flex max-w-lg items-center p-6 md:p-12">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-widest text-yellow-300">ارزش خودروی شما</p>
            <h3 className="text-2xl font-black leading-snug text-white md:text-4xl">
              سابقه سرویس کامل، <span className="cc-text-gradient">فروش بهتر</span>
            </h3>
            <p className="mt-4 text-sm leading-7 text-slate-200 md:text-base">
              تاریخچه کامل سرویس، اعتماد خریدار را جلب می‌کند.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/* ---------------- هوا خوب است؟ وقت کارواش (پیامک بر اساس پیش‌بینی هوا) ---------------- */
const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export function CarWashWeather() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
      >
        <p className="mb-3 text-xs font-semibold tracking-widest text-yellow-300">هواشناسی</p>
        <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">
          کارواش، <span className="cc-text-gradient">بدون ترس از باران</span>
        </h2>
        <p className="mt-4 text-sm leading-8 text-slate-200 md:text-base">
          اگر تا یک هفته آینده در شهر شما باران نبارد، پیامک می‌دهیم که وقت کارواش است.
        </p>
        <div className="mt-6 flex gap-1.5">
          {WEEK.map((d, i) => (
            <motion.div
              key={d}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.07 }}
              className="flex w-11 flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.07] py-2 text-[11px] text-slate-200"
            >
              <span className="text-base leading-none">☀️</span>
              {d}
            </motion.div>
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.7, type: "spring", stiffness: 180, damping: 16 }}
          className="mt-6 max-w-sm rounded-2xl rounded-br-sm border border-white/10 bg-[#2c3a5c]/90 p-4 shadow-xl"
        >
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <MessageSquareText className="size-4 text-yellow-300" /> پیامک
          </div>
          <p className="mt-2 text-sm leading-7 text-white">
            هوای تهران تا یک هفته آفتابی است؛ وقت خوبی برای کارواش پژو ۲۰۶ شماست.
          </p>
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8 }}
        className="rounded-[28px] border border-white/10 bg-white/[0.04] p-2 shadow-[0_30px_80px_-30px_rgba(59,130,246,0.6)]"
      >
        <CarWashPhoto />
      </motion.div>
    </div>
  );
}

/* ---------------- فروشندگان: لینک فروشگاه یا محصول به محصول ---------------- */
export function SellerSection({ ctaHref }: { ctaHref: string }) {
  const options = [
    { icon: Link2, title: "لینک فروشگاه", text: "آدرس سایت یا پیج اینستاگرام فروشگاه خود را ثبت کنید." },
    { icon: PackagePlus, title: "محصول به محصول", text: "لینک، قیمت و عکس هر محصول را جدا اضافه کنید." },
  ];
  const samples = [
    { icon: Droplets, title: "روغن موتور ۵W-30" },
    { icon: Disc3, title: "لنت ترمز جلو" },
    { icon: BatteryCharging, title: "باتری ۶۰ آمپر" },
    { icon: Sparkles, title: "واکس بدنه" },
  ];
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
      >
        <p className="mb-3 text-xs font-semibold tracking-widest text-yellow-300">برای فروشندگان</p>
        <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">
          فروشنده لوازم خودرو هستید؟ <span className="cc-text-gradient">اینجا دیده شوید</span>
        </h2>
        <p className="mt-4 text-sm leading-8 text-slate-200 md:text-base">
          فروشگاه یا محصولات شما در فروشگاه مراقب خودرو، جلوی چشم صاحبان خودرو قرار می‌گیرد.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {options.map((o) => (
            <div key={o.title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-yellow-400 text-slate-900">
                <o.icon className="size-5" />
              </span>
              <p className="mt-3 font-bold text-white">{o.title}</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">{o.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={ctaHref}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-yellow-400 px-6 font-bold text-slate-900 shadow-[0_10px_30px_-10px_rgba(250,204,21,0.8)] transition hover:bg-yellow-300"
          >
            <Store className="size-5" /> فروشنده شوید
          </a>
          <a
            href="/shop"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 px-6 text-white transition hover:bg-white/10"
          >
            دیدن فروشگاه
          </a>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3">
        {samples.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 40, rotate: i % 2 ? 3 : -3 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: i * 0.1, duration: 0.6 }}
            className={`overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] ${i % 2 ? "translate-y-6" : ""}`}
          >
            <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-blue-500/25 to-yellow-400/10">
              <p.icon className="size-12 text-yellow-300" />
            </div>
            <div className="p-3">
              <p className="text-sm font-semibold text-white">{p.title}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-blue-300">
                <ExternalLink className="size-3" /> خرید از سایت فروشنده
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
