import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowLeft, LayoutDashboard, Menu, X } from "lucide-react";
import { PlanPicker } from "@/components/plan-picker";
import { savePlanIntent } from "@/lib/plan-intent";
import { useAuth } from "@/hooks/use-auth";
import { Hero } from "@/components/landing/hero";
import { OilScene } from "@/components/landing/oil-scene";
import {
  CarWashWeather,
  DashboardBand,
  Features,
  ReminderGallery,
  SectionHeading,
  SellerSection,
} from "@/components/landing/sections";
import { PHOTOS, fallbackOnError, photoSrcSet, photoUrl } from "@/components/landing/photos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "مراقب خودرو | یادآور هوشمند سرویس، بیمه و معاینه فنی" },
      {
        name: "description",
        content:
          "سرویس‌ها، موعد بیمه، معاینه فنی و هزینه‌های خودرو را ثبت کنید و نزدیک هر موعد پیامک یادآوری بگیرید.",
      },
      { property: "og:title", content: "مراقب خودرو | یادآور هوشمند سرویس خودرو" },
      { property: "og:description", content: "نزدیک هر موعد سرویس، بیمه و معاینه فنی پیامک یادآوری بگیرید." },
      { property: "og:image", content: "/icon-512.png" },
    ],
  }),
  component: Landing,
});

const NAV = [
  { href: "#services", label: "نحوه کار" },
  { href: "#features", label: "امکانات" },
  { href: "#plans", label: "پلن‌ها" },
  { href: "/shop", label: "فروشگاه" },
];

function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5">
        <img src="/images/logo.png" alt="لوگوی مراقب خودرو" className="size-full object-contain" />
      </span>
      <span className={cn("text-lg font-black", light ? "text-white" : "text-[#13213c]")}>مراقب خودرو</span>
    </Link>
  );
}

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
  const [menuOpen, setMenuOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 30));

  const primaryCta = session ? (
    <Link
      to="/dashboard"
      className="inline-flex h-12 items-center gap-2 rounded-xl bg-yellow-400 px-7 text-base font-bold text-[#13213c] transition hover:bg-yellow-300"
    >
      <LayoutDashboard className="size-5" /> ورود به داشبورد
    </Link>
  ) : (
    <button
      type="button"
      onClick={goFree}
      className="group inline-flex h-12 items-center gap-2 rounded-xl bg-yellow-400 px-7 text-base font-bold text-[#13213c] transition hover:bg-yellow-300"
    >
      رایگان شروع کنید
      <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
    </button>
  );

  return (
    <div className="min-h-screen bg-white text-[#13213c]">
      {/* هدر */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled ? "bg-white/95 shadow-[0_1px_0_rgba(15,26,48,0.08)] backdrop-blur" : "bg-transparent",
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-8 px-5">
          <Logo light={!scrolled} />
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  scrolled ? "text-slate-600 hover:text-[#13213c]" : "text-white/80 hover:text-white",
                )}
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ms-auto hidden items-center gap-2 md:flex">
            {loading ? null : session ? (
              <Link to="/dashboard" className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-[#13213c] hover:bg-yellow-300">
                داشبورد
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn("rounded-xl px-4 py-2 text-sm font-semibold", scrolled ? "text-[#13213c] hover:bg-slate-100" : "text-white hover:bg-white/10")}
                >
                  ورود
                </Link>
                <button type="button" onClick={goFree} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-[#13213c] hover:bg-yellow-300">
                  شروع رایگان
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            className={cn("ms-auto rounded-lg p-2 md:hidden", scrolled ? "text-[#13213c]" : "text-white")}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="منو"
          >
            {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-5 pb-5 pt-2 shadow-lg md:hidden">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="block py-3 text-base font-medium text-[#13213c]">
                {n.label}
              </a>
            ))}
            <div className="mt-3 flex gap-2">
              <Link to={session ? "/dashboard" : "/login"} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center font-semibold">
                {session ? "داشبورد" : "ورود"}
              </Link>
              {!session && (
                <button type="button" onClick={goFree} className="flex-1 rounded-xl bg-yellow-400 py-2.5 font-bold">
                  شروع رایگان
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        <Hero>
          {primaryCta}
          <a
            href="#services"
            className="inline-flex h-12 items-center rounded-xl border border-white/30 px-7 text-base font-semibold text-white transition hover:bg-white/10"
          >
            نحوه کار
          </a>
        </Hero>

        <OilScene />

        <section id="features" className="scroll-mt-20 bg-white px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <SectionHeading eyebrow="امکانات" title="هر چیزی که برای نگهداری خودرو لازم دارید" />
            <Features />
          </div>
        </section>

        <section className="bg-[#0f1a30]">
          <ReminderGallery />
        </section>

        <section className="bg-[#f6f7fa] px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <CarWashWeather />
          </div>
        </section>

        <DashboardBand ctaHref={session ? "/dashboard" : "/register"} />

        <section id="sellers" className="scroll-mt-20 bg-white px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <SellerSection ctaHref={session ? "/seller" : "/register"} />
          </div>
        </section>

        <section id="plans" className="scroll-mt-20 bg-[#f6f7fa] px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <SectionHeading eyebrow="پلن‌ها" title="پلن مناسب خود را انتخاب کنید" />
            <PlanPicker onFree={goFree} onPaid={goPaid} freeLabel="شروع رایگان" paidLabel="انتخاب و ثبت‌نام" />
          </div>
        </section>

        {/* دعوت به ثبت‌نام */}
        <section className="relative isolate overflow-hidden bg-[#0f1a30] px-5 py-24">
          <img
            src={photoUrl(PHOTOS.cta, 1920)}
            srcSet={photoSrcSet(PHOTOS.cta, [960, 1600, 2400])}
            sizes="100vw"
            onError={fallbackOnError(PHOTOS.cta)}
            alt=""
            loading="lazy"
            className="absolute inset-0 -z-10 size-full object-cover opacity-60"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#0f1a30] via-[#0f1a30]/75 to-[#0f1a30]/20" />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-6xl"
          >
            <h2 className="max-w-xl text-3xl font-black leading-[1.45] text-white md:text-5xl md:leading-[1.35]">
              همین حالا خودرویتان را ثبت کنید
            </h2>
            <p className="mt-4 text-white/75">کمتر از یک دقیقه طول می‌کشد.</p>
            <div className="mt-8">{primaryCta}</div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 md:flex-row">
          <Logo />
          <nav className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
            <a href="#features" className="hover:text-[#13213c]">امکانات</a>
            <a href="#plans" className="hover:text-[#13213c]">پلن‌ها</a>
            <a href="/shop" className="hover:text-[#13213c]">فروشگاه</a>
            <Link to="/login" className="hover:text-[#13213c]">ورود</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
