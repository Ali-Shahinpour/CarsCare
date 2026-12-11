import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * آدمک مکانیک (public/images/mascot.png، ۹۰۰×۹۵۳ با پس‌زمینه شفاف).
 * رو به راست راه می‌رود (بالا و پایین رفتن و تاب خوردن بدن)، سرش با قدم‌ها تکان می‌خورد
 * و به سمت ماوس می‌چرخد، مردمک‌ها دنبال ماوس می‌روند و گاهی پلک می‌زند.
 */
const SRC = "/images/mascot.png";
const W = 900;
const H = 953;
// ستون سر (درصد)
const HEAD = {
  left: 48.7,
  right: 80.9,
  cut: 40.4,
  bottom: 42,
  originX: 63.3,
  originY: 41.4,
  diagTop: 35.7, // شروع برش مورب روی لبه چپ
  diagBottomX: 55.6, // پایان برش مورب روی لبه پایین لایه سر
  diagCutX: 53.85, // همان خط مورب در ارتفاع برش بدن
};
// چشم‌ها در مختصات تصویر
const EYES = [
  { cx: 494.5, cy: 211, rx: 19.5, ry: 27, px: 487, py: 221 },
  { cx: 551, cy: 226.5, rx: 27, ry: 33.5, px: 541, py: 229 },
];

export function Mascot({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tx = useMotionValue(0.4);
  const ty = useMotionValue(0);
  const sx = useSpring(tx, { stiffness: 120, damping: 15 });
  const sy = useSpring(ty, { stiffness: 120, damping: 15 });
  const headRotate = useTransform(sx, [-1, 1], [-4, 4]);
  const headX = useTransform(sx, [-1, 1], [-2, 2]);
  const headY = useTransform(sy, [-1, 1], [-1.5, 1.5]);
  const pupilX = useTransform(sx, [-1, 1], [-6, 6]);
  const pupilY = useTransform(sy, [-1, 1], [-7, 7]);
  const lid = useMotionValue(0);
  const lidScale = useSpring(lid, { stiffness: 900, damping: 40 });

  useEffect(() => {
    let last = 0;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      last = Date.now();
      const hx = r.left + (r.width * HEAD.originX) / 100;
      const hy = r.top + r.height * 0.24;
      const reach = Math.max(280, r.width);
      tx.set(Math.max(-1, Math.min(1, (e.clientX - hx) / reach)));
      ty.set(Math.max(-1, Math.min(1, (e.clientY - hy) / reach)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const idle = setInterval(() => {
      if (Date.now() - last < 3500) return;
      tx.set(Math.random() * 1.4 - 0.5);
      ty.set(Math.random() * 0.8 - 0.3);
    }, 2400);
    let blinkTimer: ReturnType<typeof setTimeout>;
    const blink = () => {
      lid.set(1);
      setTimeout(() => lid.set(0), 120);
      blinkTimer = setTimeout(blink, 2600 + Math.random() * 3400);
    };
    blinkTimer = setTimeout(blink, 2000);
    return () => {
      window.removeEventListener("pointermove", onMove);
      clearInterval(idle);
      clearTimeout(blinkTimer);
    };
  }, [tx, ty, lid]);

  // گوشه پایین‌چپ لایه سر به‌صورت مورب بریده می‌شود تا دسته آچار جزو بدن بماند و با سر تکان نخورد
  const bodyClip = `polygon(0 0, ${HEAD.left}% 0, ${HEAD.left}% ${HEAD.diagTop}%, ${HEAD.diagCutX}% ${HEAD.cut}%, ${HEAD.right}% ${HEAD.cut}%, ${HEAD.right}% 0, 100% 0, 100% 100%, 0 100%)`;
  const headClip = `polygon(${HEAD.left}% 0, ${HEAD.right}% 0, ${HEAD.right}% ${HEAD.bottom}%, ${HEAD.diagBottomX}% ${HEAD.bottom}%, ${HEAD.left}% ${HEAD.diagTop}%)`;

  return (
    <div
      ref={ref}
      className={`relative select-none ${className ?? ""}`}
      style={{ aspectRatio: `${W} / ${H}` }}
      role="img"
      aria-label="مکانیک مراقب خودرو"
    >
      {/* سایه زیر پا که با قدم‌ها کوچک و بزرگ می‌شود */}
      <div className="cc-walk-shadow absolute bottom-[1%] left-[22%] h-[4%] w-[62%] rounded-[50%] bg-black/25 blur-md" />
      {/* راه رفتن: بالا و پایین + تاب ملایم */}
      <div className="cc-walk absolute inset-0">
        <img
          src={SRC}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full"
          style={{ clipPath: bodyClip }}
        />
        <div className="cc-head-bob absolute inset-0" style={{ transformOrigin: `${HEAD.originX}% ${HEAD.originY}%` }}>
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
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden="true">
              <defs>
                {EYES.map((e, i) => (
                  <clipPath key={i} id={`mw-eye-${i}`}>
                    <ellipse cx={e.cx} cy={e.cy} rx={e.rx - 2.5} ry={e.ry - 2.5} />
                  </clipPath>
                ))}
              </defs>
              {EYES.map((e, i) => (
                <g key={i} clipPath={`url(#mw-eye-${i})`}>
                  <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill="#ffffff" />
                  <motion.g style={{ x: pupilX, y: pupilY }}>
                    <circle cx={e.px} cy={e.py} r="11.5" fill="#141414" />
                    <circle cx={e.px + 4} cy={e.py - 4} r="3.6" fill="#ffffff" />
                  </motion.g>
                  <motion.rect
                    x={e.cx - e.rx}
                    y={e.cy - e.ry}
                    width={e.rx * 2}
                    height={e.ry * 2}
                    fill="#f7b08f"
                    style={{ scaleY: lidScale, originY: 0 }}
                  />
                </g>
              ))}
            </svg>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
