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
} from "lucide-react";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { LottieSlot } from "@/components/lottie-slot";
import { Sedan } from "@/components/upload-animations";

/* ---------------- نوار پیشرفت اسکرول ---------------- */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return (
    <motion.div
      style={{ scaleX, originX: 1 }}
      className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-gradient-to-l from-cyan-400 via-violet-400 to-amber-400 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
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
            <Sparkles className="size-3.5 text-amber-300/70" />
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
      <p className="mb-3 text-xs font-semibold tracking-widest text-cyan-300">{kicker}</p>
      <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-sm leading-7 text-slate-300 md:text-base">{text}</p>}
    </motion.div>
  );
}

/* ---------------- کارت‌های امکانات با نورافکن و تیلت سه‌بعدی ---------------- */
type Feature = { icon: LucideIcon; title: string; text: string; tone: string };
const FEATURES: Feature[] = [
  { icon: Car, title: "پروفایل کامل خودروها", text: "برند، مدل، سال، پلاک و کیلومتر هر خودرو؛ برای یک ماشین یا یک ناوگان.", tone: "from-cyan-400/25" },
  { icon: Wrench, title: "تاریخچه سرویس", text: "هر سرویس با تاریخ شمسی، کیلومتر، هزینه و توضیح. سابقه‌ای که موقع فروش ارزش خودرو را بالا می‌برد.", tone: "from-violet-400/25" },
  { icon: Gauge, title: "تخمین کارکرد هوشمند", text: "میانگین کارکرد روزانه از دو سرویس آخر محاسبه و موعد کیلومتری پیش‌بینی می‌شود.", tone: "from-amber-400/25" },
  { icon: MessageSquareText, title: "پیامک یادآور", text: "چند روز قبل از سررسید سرویس، بیمه و معاینه فنی پیامک دریافت کنید.", tone: "from-emerald-400/25" },
  { icon: ShieldCheck, title: "بایگانی مدارک", text: "عکس بیمه‌نامه و کارت معاینه فنی را آپلود کنید؛ همیشه در جیب شما.", tone: "from-sky-400/25" },
  { icon: Receipt, title: "کنترل هزینه‌ها", text: "مجموع خرج نگهداری به تومان و روند هزینه‌ها؛ بدانید ماشین چقدر برایتان آب می‌خورد.", tone: "from-rose-400/25" },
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
  const bg = useMotionTemplate`radial-gradient(380px circle at ${mx}% ${my}%, rgba(56,189,248,0.16), transparent 45%)`;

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
  { km: 0, icon: Car, title: "خودرو را اضافه کنید", text: "کیلومتر فعلی و مشخصات را وارد کنید؛ کمتر از یک دقیقه.", color: "text-cyan-300" },
  { km: 4500, icon: MessageSquareText, title: "پیامک: تعویض روغن نزدیک است", text: "حدود ۵۰۰ کیلومتر مانده؛ قبل از اینکه دیر شود خبردار می‌شوید.", color: "text-amber-300" },
  { km: 12000, icon: ShieldCheck, title: "سه روز تا تمدید بیمه ثالث", text: "عکس بیمه‌نامه جدید را آپلود کنید و تاریخ بعدی خودکار ثبت شود.", color: "text-emerald-300" },
  { km: 30000, icon: ClipboardCheck, title: "معاینه فنی", text: "سه روز مانده به سررسید پیامک می‌گیرید، همراه با لینک نزدیک‌ترین مراکز معاینه فنی روی نشان.", color: "text-sky-300", image: "/images/inspection-center.jpg" },
  { km: 60000, icon: Cog, title: "تسمه تایم", text: "مهم‌ترین و گران‌ترین سرویس؛ مراقب خودرو حواسش هست.", color: "text-rose-300" },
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
      <div className="sticky top-24 z-20 mx-auto mb-10 flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-[#353a43]/85 px-5 py-3 font-display tabular-nums shadow-[0_0_40px_-10px_rgba(34,211,238,0.6)] backdrop-blur-xl">
        <Gauge className="size-5 text-cyan-300" />
        <motion.span className="min-w-20 text-center text-xl font-black text-white">{odo}</motion.span>
        <span className="text-xs text-slate-300">کیلومتر</span>
      </div>

      <div className="relative">
        {/* جاده */}
        <div className="absolute inset-y-0 right-6 w-3 rounded-full bg-slate-800 md:right-1/2 md:translate-x-1/2">
          <div className="absolute inset-x-[5px] inset-y-0 bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,0.35)_0_14px,transparent_14px_28px)]" />
          <motion.div style={{ scaleY: p, originY: 0 }} className="absolute inset-0 rounded-full bg-gradient-to-b from-cyan-400 via-violet-400 to-amber-400 shadow-[0_0_20px_rgba(34,211,238,0.7)]" />
          <motion.div style={{ top: carTop }} className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-cyan-300/50 bg-[#30353d] text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.8)]">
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
        <motion.div style={{ opacity: glow }} className="absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.25),transparent_65%)] blur-2xl" />
        <div className="cc-glow-border overflow-hidden rounded-[28px] border border-white/10 bg-[#30353d]/95 shadow-2xl backdrop-blur-2xl">
          {/* نوار بالا */}
          <div className="flex items-center gap-2 border-b border-white/5 px-5 py-3">
            <span className="size-3 rounded-full bg-rose-400/80" />
            <span className="size-3 rounded-full bg-amber-400/80" />
            <span className="size-3 rounded-full bg-emerald-400/80" />
            <span className="mx-auto flex items-center gap-2 rounded-lg bg-white/5 px-4 py-1 text-[11px] text-slate-300">
              <LayoutDashboard className="size-3.5" /> carscare.ir/dashboard
            </span>
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-[1fr_1fr_1fr_1fr] md:p-6">
            <StatTile icon={Car} label="خودروها" value={3} tone="text-cyan-300" start={inView} />
            <StatTile icon={Wrench} label="سرویس‌های ثبت‌شده" value={47} tone="text-violet-300" start={inView} />
            <StatTile icon={BellRing} label="یادآور فعال" value={9} tone="text-amber-300" start={inView} />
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
                    className="flex-1 rounded-t-lg bg-gradient-to-t from-cyan-600/40 to-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]"
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-2 rounded-2xl border border-white/5 bg-white/[0.06] p-4">
              <span className="text-xs font-semibold text-slate-200">سررسیدهای نزدیک</span>
              {[
                { icon: Droplets, t: "تعویض روغن", d: "۴۲۰ کیلومتر", c: "text-amber-300" },
                { icon: ShieldCheck, t: "بیمه ثالث", d: "۱۲ روز", c: "text-emerald-300" },
                { icon: ClipboardCheck, t: "معاینه فنی", d: "۴۰ روز", c: "text-sky-300" },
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
          className="absolute -bottom-8 -left-2 hidden w-64 rounded-2xl border border-white/10 bg-[#3c414b]/95 p-3 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:block md:-left-8"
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
        <div className="absolute inset-0 bg-gradient-to-l from-[#2c3038] via-[#2c3038]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2c3038]/80 via-transparent to-transparent" />
        <motion.div style={{ y: cardY }} className="absolute inset-y-0 right-0 flex max-w-lg items-center p-6 md:p-12">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-widest text-amber-300">ارزش خودروی شما</p>
            <h3 className="text-2xl font-black leading-snug text-white md:text-4xl">
              سابقه سرویس کامل، یعنی <span className="cc-text-gradient">فروش بهتر و سریع‌تر</span>
            </h3>
            <p className="mt-4 text-sm leading-7 text-slate-200 md:text-base">
              خریدار به خودرویی که همه سرویس‌ها، تعویض روغن‌ها و تمدیدهایش با تاریخ و کیلومتر ثبت شده
              بیشتر اعتماد می‌کند. مراقب خودرو این شناسنامه را خودکار برایتان می‌سازد.
            </p>
            <div className="mt-6">
              <CheckList items={["تاریخچه کامل با تاریخ شمسی و کیلومتر", "عکس فاکتورها و مدارک در یک جا", "گزارش هزینه‌ها برای هر خودرو"]} />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/* ---------------- هوا خوب است؟ وقت کارواش (پیامک بر اساس پیش‌بینی هوا) ---------------- */
const WEEK = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

function CarWashFallback() {
  return (
    <svg viewBox="0 0 320 200" className="w-full" aria-hidden="true">
      <defs>
        <radialGradient id="sun-g" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.6" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="cc-spin-slow" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <circle cx="262" cy="46" r="34" fill="url(#sun-g)" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x="261" y="2" width="2" height="10" rx="1" fill="#fcd34d" transform={`rotate(${i * 36} 262 46)`} />
        ))}
      </g>
      <circle cx="262" cy="46" r="16" fill="#fde68a" />
      <rect x="0" y="168" width="320" height="32" fill="#3f444c" />
      <g transform="translate(66 96) scale(1.7)">
        <Sedan id="wash" color={["#e5e7eb", "#6b7280"]} />
      </g>
      {/* آب و کف */}
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={80 + i * 20} cy={70} r="2.6" fill="#7dd3fc" className="cc-drop" style={{ animationDelay: `${(i % 4) * 0.22}s` }} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={`b${i}`} cx={84 + i * 30} cy={150 - (i % 2) * 10} r={4 + (i % 3)} fill="#fff" opacity="0.75" className="cc-float" style={{ animationDuration: `${2 + i * 0.3}s` }} />
      ))}
      <path d="M70 64 H250" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
      <path d="M250 64 V30" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function CarWashWeather() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
      >
        <p className="mb-3 text-xs font-semibold tracking-widest text-sky-300">هواشناسی هوشمند</p>
        <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">
          کارواش بروید، <span className="cc-text-gradient">بدون نگرانی از باران</span>
        </h2>
        <p className="mt-4 text-sm leading-8 text-slate-200 md:text-base">
          مراقب خودرو پیش‌بینی هوای شهر شما را هر روز بررسی می‌کند. وقتی تا یک هفته آینده بارانی در کار نباشد،
          پیامک می‌دهیم که وقت کارواش است؛ دیگر حمام ماشین با یک رگبار هدر نمی‌رود.
        </p>
        <div className="mt-6 grid grid-cols-7 gap-1.5">
          {WEEK.map((d, i) => (
            <motion.div
              key={d}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.07 }}
              className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] py-2 text-[10px] text-slate-300"
            >
              <span className="text-lg leading-none">☀️</span>
              {d}
            </motion.div>
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, type: "spring", stiffness: 180, damping: 16 }}
          className="mt-6 max-w-sm rounded-2xl rounded-br-sm border border-white/10 bg-[#3c414b]/90 p-4 shadow-xl"
        >
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <MessageSquareText className="size-4 text-emerald-300" /> پیامک · مراقب خودرو
          </div>
          <p className="mt-2 text-sm leading-7 text-white">
            هوای تهران تا یک هفته آینده آفتابی و بدون باران پیش‌بینی شده؛ با خیال راحت پژو ۲۰۶ شما را به کارواش
            ببرید، حمامش هدر نمی‌رود!
          </p>
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8 }}
        className="rounded-[28px] border border-white/10 bg-gradient-to-b from-sky-400/15 to-white/[0.03] p-6"
      >
        <LottieSlot src="/lottie/car-wash.json" className="aspect-[16/10] w-full" fallback={<CarWashFallback />} />
      </motion.div>
    </div>
  );
}
