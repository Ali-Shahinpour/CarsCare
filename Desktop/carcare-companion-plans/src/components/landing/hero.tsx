import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Check } from "lucide-react";
import { Mascot } from "./mascot";
import { PHOTOS, photoBackground } from "./photos";

/** بخش اول: عکس تمام‌عرض، تیتر، توضیح و آدمکی که به سمت متن راه می‌رود */
export function Hero({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.15]);
  const mascotX = useTransform(scrollYProgress, [0, 1], ["0%", "5%"]);

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-[#0f1a30]" aria-label="مراقب خودرو">
      <motion.div
        className="absolute inset-0 -z-10 bg-cover bg-[center_62%]"
        style={{ backgroundImage: photoBackground(PHOTOS.hero, 2400), y: bgY, scale: bgScale }}
      />
      {/* تیرگی سمت متن (راست) برای خوانایی؛ سمت چپ عکس آزاد می‌ماند */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#0f1a30] via-[#0f1a30]/80 to-[#0f1a30]/10" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-[#0f1a30]/70 to-transparent" />

      <div className="mx-auto grid min-h-[100svh] max-w-6xl items-center gap-6 px-5 pb-16 pt-28 lg:grid-cols-[1.1fr_0.9fr] lg:pb-10">
        <div className="max-w-xl text-white">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 border-r-4 border-yellow-400 pr-3 text-sm font-medium text-white/80"
          >
            یادآور هوشمند سرویس خودرو
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="text-[2.4rem] font-black leading-[1.35] sm:text-5xl lg:text-[3.6rem]"
          >
            خودروی شما هیچ‌وقت سرویسی را{" "}
            <span className="relative whitespace-nowrap">
              از دست نمی‌دهد
              <span className="absolute -bottom-1 right-0 -z-10 h-3 w-full bg-yellow-400/90" />
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-6 text-base leading-8 text-white/80 md:text-lg"
          >
            برای سرویس‌ها، موعد بیمه، معاینه فنی و هزینه‌ها. نزدیک هر موعد پیامک یادآوری دریافت می‌کنید.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="mt-9 flex flex-wrap gap-3"
          >
            {children}
          </motion.div>
          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70"
          >
            {["رایگان شروع کنید", "تقویم شمسی", "بدون نیاز به نصب"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-yellow-400" /> {t}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div style={{ x: mascotX }} className="mx-auto w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[430px]">
          <motion.div
            initial={{ opacity: 0, x: -80 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Mascot className="w-full" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
