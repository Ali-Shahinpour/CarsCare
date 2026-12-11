import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  Check,
  Gauge,
  Link2,
  MapPin,
  MessageSquareText,
  PackagePlus,
  Receipt,
  ShieldCheck,
  Store,
} from "lucide-react";
import { CarWashPhoto } from "./car-wash-photo";
import { PHOTOS, fallbackOnError, photoSrcSet, photoUrl } from "./photos";

const NAVY = "text-[#13213c]";

/* ---------------- عنوان بخش (راست‌چین، تک‌رنگ) ---------------- */
export function SectionHeading({ eyebrow, title, light }: { eyebrow?: string; title: ReactNode; light?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="mb-10 max-w-2xl"
    >
      {eyebrow && (
        <p className={`mb-3 border-r-4 border-yellow-400 pr-3 text-sm font-semibold ${light ? "text-white/70" : "text-slate-500"}`}>
          {eyebrow}
        </p>
      )}
      <h2 className={`text-3xl font-black leading-[1.45] md:text-[2.6rem] ${light ? "text-white" : NAVY}`}>{title}</h2>
    </motion.div>
  );
}

/* ---------------- امکانات: چیدمان نامتقارن با عکس واقعی ---------------- */
const SMALL_FEATURES = [
  { icon: ShieldCheck, title: "بیمه ثالث و بدنه، جدا", text: "هر کدام با سررسید، پیامک و عکس بیمه‌نامه خودش." },
  { icon: Gauge, title: "تخمین کارکرد", text: "از روی دو سرویس آخر، موعد کیلومتری بعدی پیش‌بینی می‌شود." },
  { icon: Receipt, title: "هزینه‌ها", text: "خرج نگهداری هر خودرو، جدا و یک‌جا." },
  { icon: Camera, title: "مدارک همراه شما", text: "عکس بیمه‌نامه، معاینه فنی و فاکتورها." },
];

export function Features() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7 }}
        className="group relative min-h-[380px] overflow-hidden rounded-2xl lg:col-span-7 lg:row-span-2"
      >
        <img
          src="/images/inspection-center.jpg"
          alt="سالن مرکز معاینه فنی"
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1a30]/90 via-[#0f1a30]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-400 px-3 py-1 text-xs font-bold text-[#13213c]">
            <MapPin className="size-3.5" /> معاینه فنی
          </span>
          <h3 className="mt-3 text-2xl font-black leading-snug text-white md:text-3xl">
            نزدیک موعد، نزدیک‌ترین مراکز معاینه فنی را با مسیریاب نشان می‌فرستیم
          </h3>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:row-span-2">
        {SMALL_FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: i * 0.08, duration: 0.6 }}
            className="rounded-2xl bg-[#f3f5f9] p-6 transition-colors hover:bg-[#eaeef6]"
          >
            <f.icon className="size-6 text-[#1d4ed8]" />
            <h3 className={`mt-4 text-lg font-bold ${NAVY}`}>{f.title}</h3>
            <p className="mt-1.5 text-sm leading-7 text-slate-600">{f.text}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- یادآورها: گالری افقی با اسکرول ---------------- */
const REMINDERS = [
  { img: "/images/oil-pour.jpg", tag: "تعویض روغن", title: "۵۰۰ کیلومتر مانده به موعد", sms: "پیامک: حدود ۵۰۰ کیلومتر تا تعویض روغن مانده است." },
  { img: photoUrl(PHOTOS.insurance, 840, 1120), srcSet: photoSrcSet(PHOTOS.insurance, [420, 840, 1260], 4 / 3), onError: fallbackOnError(PHOTOS.insurance), tag: "بیمه ثالث", title: "۳ روز مانده به سررسید", sms: "پیامک: سررسید بیمه ثالث ۳ روز دیگر است." },
  { img: "/images/inspection-center.jpg", tag: "معاینه فنی", title: "با لینک نزدیک‌ترین مراکز", sms: "پیامک: اعتبار معاینه فنی رو به پایان است." },
  { img: "/images/dashboard-gauges.jpg", tag: "سرویس دوره‌ای", title: "بر اساس کارکرد واقعی", sms: "پیامک: موعد سرویس دوره‌ای نزدیک است." },
  { img: "/images/car-wash.jpg", tag: "کارواش", title: "وقتی یک هفته باران نمی‌آید", sms: "پیامک: هوا تا هفته آینده آفتابی است." },
];

export function ReminderGallery() {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  const x = useTransform(p, [0, 1], [0, distance]);

  useEffect(() => {
    const measure = () => {
      const t = track.current;
      if (t) setDistance(Math.max(0, t.scrollWidth - t.clientWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-5">
          <SectionHeading eyebrow="یادآورها" title="هر یادآور، درست سر وقت" light />
        </div>
        <div ref={track} className="overflow-hidden px-5 [mask-image:linear-gradient(to_left,black_85%,transparent)]">
          <motion.div style={{ x }} className="flex w-max gap-5 pr-[max(0px,calc((100vw-72rem)/2))]">
            {REMINDERS.map((r, i) => (
              <article key={r.tag} className="group relative h-[52svh] min-h-[340px] w-[78vw] max-w-[420px] shrink-0 overflow-hidden rounded-2xl">
                <img
                  src={r.img}
                  srcSet={"srcSet" in r ? r.srcSet : undefined}
                  sizes="(min-width: 540px) 420px, 78vw"
                  onError={"onError" in r ? r.onError : undefined}
                  alt={r.tag}
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1426] via-[#0b1426]/40 to-transparent" />
                <span className="absolute right-4 top-4 font-display text-5xl font-black text-white/25">
                  {String(i + 1).padStart(2, "0").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d)}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-bold text-[#13213c]">{r.tag}</span>
                  <h3 className="mt-3 text-xl font-bold text-white">{r.title}</h3>
                  <p className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3 py-2.5 text-xs leading-6 text-[#13213c]">
                    <MessageSquareText className="mt-0.5 size-4 shrink-0 text-[#1d4ed8]" />
                    {r.sms}
                  </p>
                </div>
              </article>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- کارواش و هواشناسی ---------------- */
const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export function CarWashWeather() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
      <div>
        <SectionHeading eyebrow="هواشناسی" title="وقتی باران در راه نیست، خبرتان می‌کنیم" />
        <p className="-mt-4 max-w-md text-base leading-8 text-slate-600">
          اگر تا یک هفته آینده در شهر شما بارانی نباشد، پیامک می‌دهیم که وقت کارواش است.
        </p>
        <div className="mt-6 flex gap-1.5">
          {WEEK.map((d) => (
            <div key={d} className="flex w-11 flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-[11px] text-slate-500">
              <span className="text-base leading-none">☀️</span>
              {d}
            </div>
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-6 max-w-sm rounded-2xl rounded-br-sm bg-[#13213c] p-4 text-white shadow-lg"
        >
          <p className="flex items-center gap-1.5 text-[11px] text-white/60">
            <MessageSquareText className="size-3.5 text-yellow-400" /> پیامک · مراقب خودرو
          </p>
          <p className="mt-2 text-sm leading-7">چک کردم، هوای تهران تا هفته آینده آفتابیه؛ وقت خوبیه که ماشینو یه کارواش ببریم.</p>
        </motion.div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8 }}
        className="overflow-hidden rounded-2xl shadow-[0_30px_70px_-30px_rgba(15,26,48,0.5)]"
      >
        <CarWashPhoto />
      </motion.div>
    </div>
  );
}

/* ---------------- نوار داشبورد با عکس واقعی داشبورد خودرو ---------------- */
export function DashboardBand({ ctaHref }: { ctaHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <div ref={ref} className="relative isolate overflow-hidden bg-[#05070c]">
      <motion.img
        src={photoUrl(PHOTOS.dashboard, 1920)}
        srcSet={photoSrcSet(PHOTOS.dashboard, [960, 1600, 2400])}
        sizes="100vw"
        onError={fallbackOnError(PHOTOS.dashboard)}
        alt="داشبورد خودرو"
        loading="lazy"
        style={{ y, scale: 1.18 }}
        className="absolute inset-0 -z-10 size-full object-cover opacity-80"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#05070c] via-[#05070c]/70 to-transparent" />
      <div className="mx-auto flex min-h-[460px] max-w-6xl items-center px-5 py-20">
        <div className="max-w-lg">
          <SectionHeading eyebrow="داشبورد" title="وضعیت همه خودروهایتان، در یک صفحه" light />
          <ul className="-mt-2 grid gap-3 text-white/85">
            {["سررسیدهای نزدیک، به ترتیب فوریت", "کیلومتر تخمینی امروز هر خودرو", "هزینه‌های نگهداری ماه به ماه"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <Check className="size-5 text-yellow-400" /> {t}
              </li>
            ))}
          </ul>
          <a
            href={ctaHref}
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-yellow-400 px-6 font-bold text-[#13213c] transition hover:bg-yellow-300"
          >
            ورود به داشبورد <ArrowLeft className="size-5" />
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---------------- فروشندگان ---------------- */
export function SellerSection({ ctaHref }: { ctaHref: string }) {
  const options = [
    { icon: Link2, title: "لینک فروشگاه", text: "آدرس سایت یا پیج اینستاگرام خود را ثبت کنید." },
    { icon: PackagePlus, title: "محصول به محصول", text: "لینک، قیمت و عکس هر محصول را جدا اضافه کنید." },
  ];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <SectionHeading eyebrow="برای فروشندگان" title="لوازم یا خدمات خودرو می‌فروشید؟" />
        <p className="-mt-4 max-w-md text-base leading-8 text-slate-600">
          فروشگاه یا محصولات شما در فروشگاه مراقب خودرو، جلوی چشم صاحبان خودرو قرار می‌گیرد.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {options.map((o) => (
            <div key={o.title} className="border-t-2 border-[#13213c] pt-4">
              <o.icon className="size-6 text-[#1d4ed8]" />
              <p className={`mt-3 font-bold ${NAVY}`}>{o.title}</p>
              <p className="mt-1 text-sm leading-7 text-slate-600">{o.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={ctaHref} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#13213c] px-6 font-bold text-white transition hover:bg-[#1c2f54]">
            <Store className="size-5" /> فروشنده شوید
          </a>
          <a href="/shop" className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 px-6 font-semibold text-[#13213c] transition hover:bg-slate-50">
            دیدن فروشگاه
          </a>
        </div>
      </div>

      {/* نمونه نمایش محصول در فروشگاه */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
        className="relative mx-auto w-full max-w-md"
      >
        <div className="absolute -left-4 -top-4 h-full w-full rounded-2xl bg-yellow-400" />
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-[0_30px_70px_-30px_rgba(15,26,48,0.45)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-[#13213c]">
              <Store className="size-4 text-[#1d4ed8]" /> فروشگاه مراقب خودرو
            </span>
            <span>نمونه نمایش</span>
          </div>
          <div className="grid grid-cols-[120px_1fr] gap-4 p-5">
            <div className="flex aspect-square items-center justify-center rounded-xl bg-[#f3f5f9]">
              <img src="/images/scene/oil-jug.png" alt="" className="h-[88%] object-contain" />
            </div>
            <div>
              <p className={`font-bold ${NAVY}`}>روغن موتور 5W-30، ۵ لیتری</p>
              <p className="mt-1 text-xs text-slate-500">فروشگاه شما · تهران</p>
              <p className="mt-3 text-lg font-black text-[#1d4ed8]">قیمت شما</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#13213c]">
                خرید از سایت فروشنده <ArrowLeft className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
