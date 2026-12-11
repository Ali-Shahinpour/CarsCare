import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * آدمک مکانیک اختصاصی مراقب خودرو (SVG، بدون عکس و بدون محدودیت مجوز).
 * سر به سمت نشانگر ماوس می‌چرخد، مردمک‌ها دنبال ماوس می‌روند و گاهی پلک می‌زند.
 * در موبایل (بدون ماوس) خودش به اطراف نگاه می‌کند.
 */
const EYES = [
  { cx: 171, cy: 150 },
  { cx: 229, cy: 150 },
];

export function Mascot({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const sx = useSpring(tx, { stiffness: 140, damping: 16 });
  const sy = useSpring(ty, { stiffness: 140, damping: 16 });
  const headRotate = useTransform(sx, [-1, 1], [-12, 12]);
  const headX = useTransform(sx, [-1, 1], [-5, 5]);
  const headY = useTransform(sy, [-1, 1], [-3, 4]);
  const pupilX = useTransform(sx, [-1, 1], [-6, 6]);
  const pupilY = useTransform(sy, [-1, 1], [-5, 5]);
  const wrenchRotate = useTransform(sx, [-1, 1], [-8, 8]);
  const lid = useMotionValue(0);
  const lidScale = useSpring(lid, { stiffness: 900, damping: 40 });

  useEffect(() => {
    let last = 0;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      last = Date.now();
      const hx = r.left + r.width * 0.5;
      const hy = r.top + r.height * 0.3;
      const reach = Math.max(260, r.width * 0.9);
      tx.set(Math.max(-1, Math.min(1, (e.clientX - hx) / reach)));
      ty.set(Math.max(-1, Math.min(1, (e.clientY - hy) / reach)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const idle = setInterval(() => {
      if (Date.now() - last < 3500) return;
      tx.set(Math.random() * 1.6 - 0.8);
      ty.set(Math.random() * 1.0 - 0.4);
    }, 2200);
    let blinkTimer: ReturnType<typeof setTimeout>;
    const blink = () => {
      lid.set(1);
      setTimeout(() => lid.set(0), 130);
      blinkTimer = setTimeout(blink, 2600 + Math.random() * 3400);
    };
    blinkTimer = setTimeout(blink, 2200);
    return () => {
      window.removeEventListener("pointermove", onMove);
      clearInterval(idle);
      clearTimeout(blinkTimer);
    };
  }, [tx, ty, lid]);

  return (
    <div ref={ref} className={`relative aspect-[5/6] select-none ${className ?? ""}`} role="img" aria-label="مکانیک مراقب خودرو">
      <svg viewBox="0 0 400 480" className="size-full overflow-visible">
        <defs>
          <radialGradient id="m-skin" cx="0.42" cy="0.38" r="0.7">
            <stop offset="0" stopColor="#ffe1cc" />
            <stop offset="0.55" stopColor="#f7c3a2" />
            <stop offset="1" stopColor="#e39a78" />
          </radialGradient>
          <linearGradient id="m-skin-limb" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#e9a582" />
            <stop offset="0.45" stopColor="#ffd8bf" />
            <stop offset="1" stopColor="#e29a77" />
          </linearGradient>
          <linearGradient id="m-overall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4d8cf5" />
            <stop offset="0.55" stopColor="#2a66d9" />
            <stop offset="1" stopColor="#1b46a3" />
          </linearGradient>
          <linearGradient id="m-overall-leg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1d4cad" />
            <stop offset="0.4" stopColor="#3b7bea" />
            <stop offset="1" stopColor="#1a43a0" />
          </linearGradient>
          <linearGradient id="m-shirt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#d9dfea" />
          </linearGradient>
          <radialGradient id="m-cap" cx="0.4" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#5b9bff" />
            <stop offset="0.6" stopColor="#2563eb" />
            <stop offset="1" stopColor="#1740a8" />
          </radialGradient>
          <linearGradient id="m-brim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e4fc4" />
            <stop offset="1" stopColor="#163a8f" />
          </linearGradient>
          <linearGradient id="m-yellow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset="0.5" stopColor="#facc15" />
            <stop offset="1" stopColor="#d49a06" />
          </linearGradient>
          <linearGradient id="m-steel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7c8592" />
            <stop offset="0.35" stopColor="#eef1f5" />
            <stop offset="0.6" stopColor="#aab2bd" />
            <stop offset="1" stopColor="#6b7480" />
          </linearGradient>
          <linearGradient id="m-boot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a5a3c" />
            <stop offset="1" stopColor="#4a2e1d" />
          </linearGradient>
          <radialGradient id="m-eye" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.8" stopColor="#f1f3f7" />
            <stop offset="1" stopColor="#cfd5df" />
          </radialGradient>
          <radialGradient id="m-iris" cx="0.4" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#6b4a32" />
            <stop offset="0.5" stopColor="#3b2416" />
            <stop offset="1" stopColor="#120a05" />
          </radialGradient>
          <filter id="m-soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          {EYES.map((e, i) => (
            <clipPath key={i} id={`m-eye-clip-${i}`}>
              <ellipse cx={e.cx} cy={e.cy} rx="16" ry="19" />
            </clipPath>
          ))}
        </defs>

        {/* سایه زمین */}
        <ellipse cx="205" cy="462" rx="120" ry="14" fill="#000" opacity="0.35" filter="url(#m-soft)" />

        {/* پاها */}
        <path d="M152 318 h46 l-4 118 h-40 z" fill="url(#m-overall-leg)" />
        <path d="M202 318 h46 l4 118 h-40 z" fill="url(#m-overall-leg)" />
        <path d="M200 330 v100" stroke="#163a8f" strokeWidth="3" opacity="0.6" />
        <rect x="160" y="372" width="28" height="22" rx="5" fill="#1a43a0" opacity="0.5" />
        {/* کفش */}
        <path d="M146 432 h52 q6 0 6 8 v8 q0 6 -6 6 h-60 q-8 0 -8 -7 q0 -15 16 -15 z" fill="url(#m-boot)" />
        <path d="M208 432 h52 q14 0 16 15 q0 7 -8 7 h-60 q-6 0 -6 -6 v-8 q0 -8 6 -8 z" fill="url(#m-boot)" />
        <path d="M140 452 h64 M210 452 h64" stroke="#2b1a10" strokeWidth="4" strokeLinecap="round" />

        {/* بازوی راست (پایین، جعبه ابزار زرد) */}
        <path d="M258 238 q30 10 34 58 l-18 4 q-6 -32 -24 -40 z" fill="url(#m-shirt)" />
        <path d="M278 294 q4 26 6 36" stroke="url(#m-skin-limb)" strokeWidth="24" strokeLinecap="round" />
        <g>
          <rect x="250" y="338" width="94" height="58" rx="9" fill="url(#m-yellow)" />
          <rect x="250" y="338" width="94" height="14" rx="6" fill="#fde68a" opacity="0.7" />
          <rect x="290" y="356" width="14" height="10" rx="2" fill="#1f2b45" />
          <path d="M276 340 v-12 q0 -8 8 -8 h26 q8 0 8 8 v12" fill="none" stroke="#1f2b45" strokeWidth="6" strokeLinecap="round" />
          <path d="M250 372 h94" stroke="#b07f04" strokeWidth="2" opacity="0.6" />
        </g>
        <circle cx="285" cy="331" r="14" fill="url(#m-skin)" />

        {/* بدن: تی‌شرت */}
        <path d="M140 236 q60 -22 120 0 l6 34 q-12 6 -24 4 l-2 54 h-80 l-2 -54 q-12 2 -24 -4 z" fill="url(#m-shirt)" />
        {/* لباس‌کار (سینه‌بند) */}
        <path d="M158 262 h84 v58 q0 6 -6 6 h-72 q-6 0 -6 -6 z" fill="url(#m-overall)" />
        <path d="M158 262 l-12 -26 M242 262 l12 -26" stroke="url(#m-overall)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="166" cy="268" r="6" fill="url(#m-yellow)" stroke="#a87a05" />
        <circle cx="234" cy="268" r="6" fill="url(#m-yellow)" stroke="#a87a05" />
        {/* جیب با لوگو */}
        <rect x="180" y="278" width="40" height="30" rx="6" fill="#2257c9" stroke="#163a8f" strokeWidth="1.5" />
        <g transform="translate(200 293)">
          <circle r="9" fill="url(#m-yellow)" />
          <path d="M-4 4 l7 -7 m-1 -2 a3 3 0 1 1 3 3" stroke="#1f2b45" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
        {/* کمربند */}
        <rect x="150" y="318" width="100" height="12" rx="3" fill="#5a3a24" />
        <rect x="192" y="316" width="16" height="16" rx="3" fill="none" stroke="url(#m-steel)" strokeWidth="3" />

        {/* بازوی چپ (بالا، آچار) */}
        <path d="M144 238 q-44 6 -58 -34 l20 -9 q10 22 38 23 z" fill="url(#m-shirt)" />
        <path d="M94 200 q-14 -24 -14 -48" stroke="url(#m-skin-limb)" strokeWidth="24" strokeLinecap="round" />
        <g transform="translate(-26 -14)">
        <motion.g style={{ rotate: wrenchRotate, originX: 0.5, originY: 0.75 }}>
          <rect x="99" y="96" width="14" height="96" rx="7" fill="url(#m-steel)" />
          <path d="M92 92 q14 -26 28 0 l-6 6 l-4 -10 h-8 l-4 10 z" fill="url(#m-steel)" stroke="#6b7480" strokeWidth="1.2" />
          <circle cx="106" cy="196" r="12" fill="none" stroke="url(#m-steel)" strokeWidth="7" />
          <rect x="102" y="118" width="8" height="40" rx="4" fill="#fff" opacity="0.35" />
        </motion.g>
        <circle cx="106" cy="166" r="15" fill="url(#m-skin)" />
        <path d="M95 160 h22 M95 166 h22 M96 172 h20" stroke="#d48a68" strokeWidth="1.4" opacity="0.6" />
        </g>

        {/* گردن */}
        <rect x="186" y="208" width="28" height="30" rx="10" fill="#e8a483" />

        {/* سر */}
        <motion.g style={{ rotate: headRotate, x: headX, y: headY, transformOrigin: "200px 222px" }}>
          {/* گوش‌ها */}
          <ellipse cx="124" cy="156" rx="15" ry="19" fill="url(#m-skin)" />
          <ellipse cx="276" cy="156" rx="15" ry="19" fill="url(#m-skin)" />
          <ellipse cx="126" cy="157" rx="7" ry="10" fill="#e39a78" opacity="0.6" />
          <ellipse cx="274" cy="157" rx="7" ry="10" fill="#e39a78" opacity="0.6" />
          {/* صورت */}
          <ellipse cx="200" cy="150" rx="77" ry="80" fill="url(#m-skin)" />
          {/* مو کنار شقیقه */}
          <path d="M126 128 q4 -26 26 -36 l-4 34 q-10 0 -22 2 z" fill="#5a3826" />
          <path d="M274 128 q-4 -26 -26 -36 l4 34 q10 0 22 2 z" fill="#5a3826" />
          {/* گونه‌ها */}
          <ellipse cx="150" cy="182" rx="15" ry="9" fill="#ff8f8f" opacity="0.32" />
          <ellipse cx="250" cy="182" rx="15" ry="9" fill="#ff8f8f" opacity="0.32" />
          {/* ابروها */}
          <path d="M152 124 q19 -11 36 -2" stroke="#4a2c1c" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M212 122 q17 -9 36 2" stroke="#4a2c1c" strokeWidth="7" fill="none" strokeLinecap="round" />
          {/* چشم‌ها */}
          {EYES.map((e, i) => (
            <g key={i}>
              <ellipse cx={e.cx} cy={e.cy} rx="16.5" ry="19.5" fill="#d9a184" opacity="0.5" />
              <ellipse cx={e.cx} cy={e.cy} rx="16" ry="19" fill="url(#m-eye)" />
              <g clipPath={`url(#m-eye-clip-${i})`}>
                <motion.g style={{ x: pupilX, y: pupilY }}>
                  <ellipse cx={e.cx} cy={e.cy + 1} rx="9.5" ry="11" fill="url(#m-iris)" />
                  <ellipse cx={e.cx} cy={e.cy + 1} rx="5" ry="6" fill="#050302" />
                  <circle cx={e.cx + 3.5} cy={e.cy - 4} r="3.4" fill="#fff" />
                  <circle cx={e.cx - 3} cy={e.cy + 5} r="1.4" fill="#fff" opacity="0.7" />
                </motion.g>
                <ellipse cx={e.cx} cy={e.cy - 19} rx="18" ry="6" fill="#b47a5e" opacity="0.25" />
                <motion.rect
                  x={e.cx - 18}
                  y={e.cy - 21}
                  width="36"
                  height="42"
                  fill="url(#m-skin)"
                  style={{ scaleY: lidScale, originY: 0 }}
                />
              </g>
            </g>
          ))}
          {/* بینی */}
          <ellipse cx="200" cy="176" rx="12" ry="10" fill="#f2a487" />
          <ellipse cx="196" cy="172" rx="4" ry="3" fill="#fff" opacity="0.5" />
          {/* لبخند */}
          <path d="M180 196 q20 16 40 0" stroke="#7a3b2a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M186 200 q14 8 28 0" stroke="#fff" strokeWidth="2" fill="none" opacity="0.5" strokeLinecap="round" />
          {/* کلاه */}
          <path d="M122 120 q4 -70 78 -72 q74 2 78 72 q-78 -14 -156 0 z" fill="url(#m-cap)" />
          <path d="M200 48 v64" stroke="#1740a8" strokeWidth="2" opacity="0.5" />
          <circle cx="200" cy="50" r="5" fill="#1740a8" />
          <path d="M118 120 q82 -18 164 0 q4 14 -6 18 q-76 -14 -152 0 q-10 -4 -6 -18 z" fill="url(#m-brim)" />
          <path d="M126 122 q74 -14 148 0" stroke="#5b9bff" strokeWidth="2" fill="none" opacity="0.6" />
          {/* لوگوی کلاه */}
          <g transform="translate(200 86)">
            <circle r="15" fill="url(#m-yellow)" stroke="#d49a06" strokeWidth="1.5" />
            <path d="M-6 6 l10 -10 m-2 -3 a4 4 0 1 1 4 4" stroke="#1f2b45" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
          <ellipse cx="168" cy="72" rx="16" ry="8" fill="#fff" opacity="0.18" transform="rotate(-20 168 72)" />
        </motion.g>
      </svg>
    </div>
  );
}
