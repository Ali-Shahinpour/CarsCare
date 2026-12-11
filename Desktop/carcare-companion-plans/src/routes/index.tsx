import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowLeft, Car, LayoutDashboard, Sparkles } from "lucide-react";
import { PlanPicker } from "@/components/plan-picker";
import { savePlanIntent } from "@/lib/plan-intent";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Hero } from "@/components/landing/hero";
import { OilScene } from "@/components/landing/oil-scene";
import {
  CheckList,
  DashboardPreview,
  FeatureGrid,
  ResaleBanner,
  CarWashWeather,
  SellerSection,
  RoadJourney,
  ScrollProgress,
  SectionTitle,
  ServiceMarquee,
  StatsBand,
} from "@/components/landing/sections";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "مراقب خودرو | مدیریت هوشمند سرویس و نگهداری خودرو" },
      {
        name: "description",
        content:
          "با مراقب خودرو تاریخچه سرویس، تخمین کارکرد، سررسید بیمه و معاینه فنی و هزینه‌های خودرو را یک‌جا مدیریت کنید و نزدیک هر موعد پیامک بگیرید.",
      },
      { property: "og:title", content: "مراقب خودرو | مدیریت هوشمند سرویس و نگهداری خودرو" },
      {
        property: "og:description",
        content: "ثبت سرویس‌ها، پیامک یادآور، بایگانی مدارک و کنترل هزینه‌های خودرو در یک اپلیکیشن فارسی.",
      },
    ],
  }),
  component: Landing,
});

const NAV = [
  { href: "#services", label: "نحوه کار" },
  { href: "#features", label: "امکانات" },
  { href: "#journey", label: "مسیر خودرو" },
  { href: "#plans", label: "پلن‌ها" },
  { href: "/shop", label: "فروشگاه" },
];

function Landing() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const goFree = () => {
    savePlanIntent(null);
    navigate({ to: session ? "/dashboard" : "/register" });
  };
  const goPaid = (plan: string, months: number) => {
    if (session) {
      savePlanIntent({ plan_id: plan, months });
      navigate({ to: "/dashboard" });
    } else navigate({ to: "/register", search: { plan, months } });
  };

  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 40));

  const primaryCta = session ? (
    <Button asChild size="lg" className="h-12 rounded-2xl px-7 text-base shadow-[0_0_40px_-5px_rgba(59,130,246,0.7)]">
      <Link to="/dashboard">
        <LayoutDashboard className="size-5" /> ورود به داشبورد
      </Link>
    </Button>
  ) : (
    <Button
      size="lg"
      onClick={goFree}
      className="group h-12 rounded-2xl px-7 text-base shadow-[0_0_40px_-5px_rgba(59,130,246,0.7)]"
    >
      رایگان شروع کنید
      <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
    </Button>
  );

  return (
    <div className="dark cc-graphite relative min-h-screen overflow-x-clip text-foreground">
      <ScrollProgress />

      {/* هدر شیشه‌ای */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled ? "border-b border-white/10 bg-[#1f2b45]/75 backdrop-blur-xl" : "bg-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-white">
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-[0_0_24px_rgba(59,130,246,0.6)]">
              <Car className="size-5" />
            </span>
            <span className="text-base">مراقب خودرو</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            {loading ? null : session ? (
              <Button asChild size="sm" className="rounded-xl">
                <Link to="/dashboard">داشبورد</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="text-slate-200 hover:bg-white/10 hover:text-white">
                  <Link to="/login">ورود</Link>
                </Button>
                <Button size="sm" onClick={goFree} className="rounded-xl">
                  شروع رایگان
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <Hero>
          {primaryCta}
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-2xl border-white/20 bg-white/5 px-7 text-base text-white backdrop-blur hover:bg-white/10 hover:text-white"
          >
            <a href="#services">ببینید چطور کار می‌کند</a>
          </Button>
        </Hero>

        <ServiceMarquee />

        <OilScene />

        <section id="features" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-28">
          <SectionTitle
            kicker="امکانات"
            title={
              <>
                هر چیزی که برای <span className="cc-text-gradient">نگهداری خودرو</span> لازم دارید
              </>
            }
          />
          <FeatureGrid />
        </section>

        <section className="px-4 pb-10">
          <ResaleBanner />
        </section>

        <section id="journey" className="relative isolate scroll-mt-20 overflow-hidden px-4 py-24">
          {/* آمپرهای واقعی در پس‌زمینه */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-cover bg-center opacity-35"
            style={{ backgroundImage: "url('/images/dashboard-gauges.jpg')" }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-[#22304d]/40 via-[#1f2b45]/80 to-[#1f2b45]" />
          <SectionTitle
            kicker="مسیر خودروی شما"
            title={
              <>
                ۶۰ هزار کیلومتر، <span className="cc-text-gradient">بدون حتی یک فراموشی</span>
              </>
            }
          />
          <RoadJourney />
        </section>

        <section className="relative px-4 py-24">
          <CarWashWeather />
        </section>

        <section className="relative overflow-hidden px-4 py-28">
          <SectionTitle
            kicker="داشبورد"
            title={
              <>
                همه‌چیز در <span className="cc-text-gradient">یک نگاه</span>
              </>
            }
          />
          <DashboardPreview />
        </section>

        <section id="sellers" className="relative scroll-mt-20 px-4 py-24">
          <SellerSection ctaHref={session ? "/seller" : "/register"} />
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 pt-10">
          <StatsBand />
        </section>

        <section id="plans" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 pb-24">
          <div className="pointer-events-none absolute inset-x-0 top-20 -z-0 mx-auto h-72 max-w-3xl rounded-full bg-blue-500/10 blur-3xl" />
          <SectionTitle
            kicker="پلن‌ها و قیمت‌ها"
            title="پلن مناسب خود را انتخاب کنید"
            text="رایگان شروع کنید؛ پلن‌های ۱، ۳، ۶ و ۱۲ ماهه."
          />
          <div className="relative">
            <PlanPicker onFree={goFree} onPaid={goPaid} freeLabel="شروع رایگان" paidLabel="انتخاب و ثبت‌نام" />
          </div>
        </section>

        <section className="px-4 pb-28">
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="cc-glow-border cc-noise relative isolate mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-white/10 bg-[#26334f] p-10 text-center md:p-16"
          >
            <div
              className="absolute inset-0 -z-10 bg-cover bg-center"
              style={{ backgroundImage: "url('/images/mercedes-white-sunset.jpg')" }}
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#172038]/95 via-[#172038]/75 to-[#172038]/40" />
            <div className="pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-blue-500/20 blur-3xl" />
            <Sparkles className="relative mx-auto size-8 text-yellow-300" />
            <h2 className="relative mt-4 text-3xl font-black text-white md:text-5xl">
              از امروز، <span className="cc-text-gradient">هیچ موعدی</span> را فراموش نکنید
            </h2>
            <div className="relative mx-auto mt-6 flex w-fit">
              <CheckList items={["پلن رایگان", "بدون کارت بانکی"]} />
            </div>
            <div className="relative mt-8 flex justify-center">{primaryCta}</div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 md:flex-row">
          <span>مراقب خودرو — مدیریت هوشمند سرویس و نگهداری خودرو</span>
          <span className="flex gap-4">
            <Link to="/login" className="hover:text-slate-300">ورود</Link>
            <Link to="/register" className="hover:text-slate-300">ثبت‌نام</Link>
            <a href="#plans" className="hover:text-slate-300">پلن‌ها</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
