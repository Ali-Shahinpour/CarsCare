/**
 * عکس کارواش با پاشش آب زنده: جت آب از نازل تا چرخ، قطره‌ها، مه و پاشیدن روی بدنه.
 * مختصات بر اساس public/images/car-wash.jpg (۱۶۰۰×۱۰۶۷).
 */
const NOZZLE = { x: 787, y: 361 };
const TARGET = { x: 505, y: 596 };

// عدد شبه‌تصادفی ثابت تا رندر سرور و مرورگر یکی باشد
function rand(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const DROPS = Array.from({ length: 64 }, (_, i) => {
  const spread = (rand(i) - 0.5) * 70;
  const sag = 10 + rand(i + 100) * 40;
  const ex = TARGET.x + spread * 0.9;
  const ey = TARGET.y + spread * 0.6 + rand(i + 200) * 20;
  const mx = (NOZZLE.x + ex) / 2 + spread * 0.3;
  const my = (NOZZLE.y + ey) / 2 + sag;
  return {
    path: `M${NOZZLE.x} ${NOZZLE.y} Q ${mx} ${my} ${ex} ${ey}`,
    r: 2 + rand(i + 300) * 3.4,
    dur: 0.38 + rand(i + 400) * 0.3,
    begin: rand(i + 500) * 0.7,
    o: 0.55 + rand(i + 600) * 0.45,
  };
});

const SPLASH = Array.from({ length: 22 }, (_, i) => {
  const a = -Math.PI * (0.15 + rand(i + 700) * 0.95);
  const d = 30 + rand(i + 800) * 70;
  return {
    path: `M${TARGET.x} ${TARGET.y} q ${Math.cos(a) * d * 0.6} ${Math.sin(a) * d} ${Math.cos(a) * d} ${Math.sin(a) * d * 0.4 + 40}`,
    r: 1.2 + rand(i + 900) * 2,
    dur: 0.5 + rand(i + 1000) * 0.4,
    begin: rand(i + 1100) * 0.8,
  };
});

const DRIPS = [
  { x: 150, y: 985 },
  { x: 215, y: 1000 },
  { x: 342, y: 990 },
  { x: 515, y: 815 },
  { x: 560, y: 820 },
];

export function CarWashPhoto() {
  const jet = `M${NOZZLE.x} ${NOZZLE.y} Q ${(NOZZLE.x + TARGET.x) / 2} ${(NOZZLE.y + TARGET.y) / 2 + 14} ${TARGET.x} ${TARGET.y}`;
  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[24px]">
      <img
        src="/images/car-wash.jpg"
        alt="شستشوی خودرو با کارواش"
        loading="lazy"
        className="absolute inset-0 size-full object-cover"
      />
      <svg viewBox="0 0 1600 1067" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <linearGradient id="cone" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#e0f2fe" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="mist" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <filter id="blur6">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id="blur2">
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
          {/* سایه ملایم تا آب روی بدنه سفید دیده شود */}
          <filter id="water" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#1e3a8a" floodOpacity="0.45" />
          </filter>
          <radialGradient id="drop" cx="0.35" cy="0.35" r="0.65">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.6" stopColor="#dbeafe" />
            <stop offset="1" stopColor="#93c5fd" />
          </radialGradient>
        </defs>

        {/* مخروط مه آب */}
        <path
          d={`M${NOZZLE.x} ${NOZZLE.y - 2} L${TARGET.x + 40} ${TARGET.y - 55} L${TARGET.x - 45} ${TARGET.y + 40} Z`}
          fill="url(#cone)"
          filter="url(#blur6)"
          opacity="0.45"
        >
          <animate attributeName="opacity" values="0.35;0.55;0.4;0.5;0.35" dur="0.6s" repeatCount="indefinite" />
        </path>

        {/* جت اصلی */}
        <g filter="url(#water)">
        <path d={jet} stroke="#bfdbfe" strokeOpacity="0.75" strokeWidth="7" fill="none" filter="url(#blur2)" />
        <path d={jet} stroke="#fff" strokeOpacity="0.95" strokeWidth="3" fill="none" strokeDasharray="16 18" strokeLinecap="round">
          <animate attributeName="stroke-dashoffset" from="0" to="-68" dur="0.16s" repeatCount="indefinite" />
        </path>
        </g>

        {/* قطره‌ها */}
        <g filter="url(#water)">
        {DROPS.map((d, i) => (
          <circle key={i} r={d.r} fill="url(#drop)" opacity={d.o}>
            <animateMotion path={d.path} dur={`${d.dur}s`} begin={`${d.begin}s`} repeatCount="indefinite" />
          </circle>
        ))}
        </g>

        {/* برخورد با چرخ */}
        {[0, 1, 2].map((i) => (
          <circle key={`m${i}`} cx={TARGET.x} cy={TARGET.y} r="40" fill="url(#mist)">
            <animate attributeName="r" values="18;70" dur="0.9s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0" dur="0.9s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {SPLASH.map((d, i) => (
          <circle key={`s${i}`} r={d.r + 0.6} fill="url(#drop)" opacity="0.9" filter="url(#water)">
            <animateMotion path={d.path} dur={`${d.dur}s`} begin={`${d.begin}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0" dur={`${d.dur}s`} begin={`${d.begin}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* چکه آب از بدنه */}
        {DRIPS.map((p, i) => (
          <ellipse key={`d${i}`} cx={p.x} cy={p.y} rx="3" ry="4.4" fill="url(#drop)" opacity="0.85" filter="url(#water)">
            <animate attributeName="cy" values={`${p.y};${p.y + 70}`} dur={`${1.1 + i * 0.17}s`} begin={`${i * 0.4}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.85;0" dur={`${1.1 + i * 0.17}s`} begin={`${i * 0.4}s`} repeatCount="indefinite" />
          </ellipse>
        ))}
      </svg>
    </div>
  );
}
