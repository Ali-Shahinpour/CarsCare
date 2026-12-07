import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * جایگاه انیمیشن Lottie.
 * اگر فایل JSON در public/lottie وجود داشته باشد پخش می‌شود؛ وگرنه fallback (انیمیشن داخلی سایت) نمایش داده می‌شود.
 * فایل‌ها را می‌توانید از LottieFiles (Lottie JSON) دانلود و با نام‌های public/lottie/README.md قرار دهید.
 */
const availability = new Map<string, Promise<object | null>>();

function loadJson(src: string): Promise<object | null> {
  let p = availability.get(src);
  if (!p) {
    p = fetch(src, { cache: "force-cache" })
      .then(async (r) => {
        if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) return null;
        const data = (await r.json()) as { layers?: unknown };
        return data && typeof data === "object" && "layers" in data ? data : null;
      })
      .catch(() => null);
    availability.set(src, p);
  }
  return p;
}

export function LottieSlot({
  src,
  fallback,
  className,
  loop = true,
  speed = 1,
}: {
  src: string;
  fallback: ReactNode;
  className?: string;
  loop?: boolean;
  speed?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"checking" | "lottie" | "fallback">("checking");

  useEffect(() => {
    let cancelled = false;
    let anim: { destroy: () => void; setSpeed: (s: number) => void } | null = null;
    void loadJson(src).then(async (data) => {
      if (cancelled) return;
      if (!data || !box.current) {
        setState("fallback");
        return;
      }
      try {
        const mod = await import("lottie-web/build/player/lottie_light");
        const lottie = (mod as { default?: unknown }).default ?? mod;
        if (cancelled || !box.current) return;
        anim = (lottie as { loadAnimation: (o: object) => typeof anim }).loadAnimation({
          container: box.current,
          renderer: "svg",
          loop,
          autoplay: true,
          animationData: data,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
        });
        anim?.setSpeed(speed);
        setState("lottie");
      } catch {
        setState("fallback");
      }
    });
    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [src, loop, speed]);

  return (
    <div className={className}>
      <div ref={box} className={state === "lottie" ? "size-full" : "hidden"} aria-hidden="true" />
      {state === "fallback" && fallback}
    </div>
  );
}
