import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * آدمک مکانیک: سر و چشم‌ها به سمت نشانگر ماوس می‌چرخند و گاهی پلک می‌زند.
 * تصویر: public/images/mascot.png (۷۶۸×۷۶۸ با پس‌زمینه شفاف). مختصات زیر بر اساس همین ترکیب‌بندی است؛
 * اگر نسخه باکیفیت‌تر همین تصویر را جایگزین کنید (هر اندازه‌ای، همان ترکیب‌بندی) نیازی به تغییر نیست.
 */
const SRC = "/images/mascot.png";
// ستون سر (درصد از عرض/ارتفاع تصویر)
const HEAD = { left: 37.9, right: 66, bottom: 34.9, cut: 31.5, originX: 52, originY: 33 };
// چشم‌ها در مختصات ۷۶۸
const EYES = [
  { cx: 364, cy: 158, rx: 13.5, ry: 16.5, px: 366, py: 158 },
  { cx: 422, cy: 156.5, rx: 14, ry: 16.5, px: 420, py: 156 },
];
const PUPIL = { rx: 8, ry: 10.5, maxX: 5.5, maxY: 4.5 };

export function Mascot({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tx = useMotionValue(0); // -1..1
  const ty = useMotionValue(0);
  const sx = useSpring(tx, { stiffness: 140, damping: 16 });
  const sy = useSpring(ty, { stiffness: 140, damping: 16 });
  const headRotate = useTransform(sx, [-1, 1], [-11, 11]);
  const headX = useTransform(sx, [-1, 1], [-6, 6]);
  const headY = useTransform(sy, [-1, 1], [-4, 4]);
  const pupilX = useTransform(sx, [-1, 1], [-PUPIL.maxX, PUPIL.maxX]);
  const pupilY = useTransform(sy, [-1, 1], [-PUPIL.maxY, PUPIL.maxY]);
  const lid = useMotionValue(0);

  useEffect(() => {
    let last = Date.now();
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      last = Date.now();
      // مرکز سر روی صفحه
      const hx = r.left + (r.width * HEAD.originX) / 100;
      const hy = r.top + (r.height * 20) / 100;
      const dx = e.clientX - hx;
      const dy = e.clientY - hy;
      const reach = Math.max(260, r.width * 0.9);
      tx.set(Math.max(-1, Math.min(1, dx / reach)));
      ty.set(Math.max(-1, Math.min(1, dy / reach)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // بدون ماوس (موبایل): هر چند ثانیه به یک طرف نگاه می‌کند
    const idle = setInterval(() => {
      if (Date.now() - last < 3500) return;
      tx.set(Math.random() * 1.6 - 0.8);
      ty.set(Math.random() * 1.0 - 0.4);
    }, 2200);

    // پلک زدن
    let blinkTimer: ReturnType<typeof setTimeout>;
    const blink = () => {
      lid.set(1);
      setTimeout(() => lid.set(0), 130);
      blinkTimer = setTimeout(blink, 2800 + Math.random() * 3200);
    };
    blinkTimer = setTimeout(blink, 2500);

    return () => {
      window.removeEventListener("pointermove", onMove);
      clearInterval(idle);
      clearTimeout(blinkTimer);
    };
  }, [tx, ty, lid]);

  const lidScale = useSpring(lid, { stiffness: 900, damping: 40 });

  const bodyClip = `polygon(0 0, ${HEAD.left}% 0, ${HEAD.left}% ${HEAD.cut}%, ${HEAD.right}% ${HEAD.cut}%, ${HEAD.right}% 0, 100% 0, 100% 100%, 0 100%)`;
  const headClip = `polygon(${HEAD.left}% 0, ${HEAD.right}% 0, ${HEAD.right}% ${HEAD.bottom}%, ${HEAD.left}% ${HEAD.bottom}%)`;

  return (
    <div ref={ref} className={`relative aspect-square select-none ${className ?? ""}`} aria-label="مکانیک مراقب خودرو" role="img">
      {/* بدن */}
      <img src={SRC} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" style={{ clipPath: bodyClip }} />
      {/* سر + چشم‌ها */}
      <motion.div
        className="absolute inset-0"
        style={{
          clipPath: headClip,
          rotate: headRotate,
          x: headX,
          y: headY,
          transformOrigin: `${HEAD.originX}% ${HEAD.originY}%`,
        }}
      >
        <img src={SRC} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" />
        <svg viewBox="0 0 768 768" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <radialGradient id="eye-white" cx="0.5" cy="0.45" r="0.6">
              <stop offset="0" stopColor="#fbf6f1" />
              <stop offset="0.75" stopColor="#efe4dc" />
              <stop offset="1" stopColor="#cdb8ae" />
            </radialGradient>
            <radialGradient id="pupil" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#3a2a22" />
              <stop offset="0.55" stopColor="#1a120e" />
              <stop offset="1" stopColor="#050302" />
            </radialGradient>
            <linearGradient id="lid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#efc4ad" />
              <stop offset="1" stopColor="#d79e86" />
            </linearGradient>
            {EYES.map((e, i) => (
              <clipPath key={i} id={`eye-clip-${i}`}>
                <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
              </clipPath>
            ))}
          </defs>
          {EYES.map((e, i) => (
            <g key={i}>
              <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 0.6} ry={e.ry + 0.6} fill="url(#eye-white)" />
              <g clipPath={`url(#eye-clip-${i})`}>
                <motion.g style={{ x: pupilX, y: pupilY }}>
                  <ellipse cx={e.px} cy={e.py} rx={PUPIL.rx} ry={PUPIL.ry} fill="url(#pupil)" />
                  <ellipse cx={e.px} cy={e.py} rx={PUPIL.rx} ry={PUPIL.ry} fill="none" stroke="#5a3d2e" strokeOpacity="0.5" strokeWidth="1.4" />
                  <circle cx={e.px + 3} cy={e.py - 4} r="2.6" fill="#fff" opacity="0.95" />
                  <circle cx={e.px - 2.5} cy={e.py + 3.5} r="1.1" fill="#fff" opacity="0.6" />
                </motion.g>
                {/* سایه پلک بالا */}
                <ellipse cx={e.cx} cy={e.cy - e.ry} rx={e.rx + 2} ry={6} fill="#7a4a3a" opacity="0.22" />
                {/* پلک */}
                <motion.rect
                  x={e.cx - e.rx - 2}
                  y={e.cy - e.ry - 2}
                  width={(e.rx + 2) * 2}
                  height={(e.ry + 2) * 2}
                  fill="url(#lid)"
                  style={{ scaleY: lidScale, originY: 0 }}
                />
              </g>
            </g>
          ))}
        </svg>
      </motion.div>
    </div>
  );
}
