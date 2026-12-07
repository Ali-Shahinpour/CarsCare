import type { Ref } from "react";

/**
 * طراحی‌های واقع‌گرا (نه کارتونی) برای صحنه‌ها: موتور ۴ سیلندر با پوشش پلاستیکی، درپوش روغن،
 * گیج روغن، منبع آب رادیاتور، و گالن ۴ لیتری روغن موتور.
 * از نور جهت‌دار، بافت فلز ریخته‌گری، سایه تماسی و هایلایت براق استفاده شده است.
 *
 * اگر عکس واقعی در public/images/scene/ قرار دهید (engine.png و oil-jug.png با پس‌زمینه شفاف)
 * به‌جای این طراحی‌ها از عکس استفاده می‌شود (oil-scene.tsx).
 */

/** تعاریف مشترک گرادیان‌ها و فیلترها — یک بار داخل <svg> رندر شود */
export function ArtDefs() {
  return (
    <defs>
      {/* بافت فلز ریخته‌گری */}
      <filter id="cast-metal" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" result="noise" />
        <feColorMatrix in="noise" type="saturate" values="0" result="mono" />
        <feComponentTransfer in="mono" result="grain">
          <feFuncA type="table" tableValues="0 0.22" />
        </feComponentTransfer>
        <feComposite in="grain" in2="SourceGraphic" operator="in" result="g2" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="g2" />
        </feMerge>
      </filter>
      {/* بافت پلاستیک مات پوشش موتور */}
      <filter id="plastic-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="9" result="n" />
        <feColorMatrix in="n" type="saturate" values="0" result="m" />
        <feComponentTransfer in="m" result="gr">
          <feFuncA type="table" tableValues="0 0.14" />
        </feComponentTransfer>
        <feComposite in="gr" in2="SourceGraphic" operator="in" result="g" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="g" />
        </feMerge>
      </filter>
      <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
      <filter id="ao" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <filter id="glow-amber" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <linearGradient id="alu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e7eaee" />
        <stop offset="0.18" stopColor="#b9bfc7" />
        <stop offset="0.55" stopColor="#8b929c" />
        <stop offset="0.8" stopColor="#6c737d" />
        <stop offset="1" stopColor="#4d535c" />
      </linearGradient>
      <linearGradient id="alu-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5b616a" />
        <stop offset="0.3" stopColor="#9aa1aa" />
        <stop offset="0.7" stopColor="#7c838d" />
        <stop offset="1" stopColor="#474c54" />
      </linearGradient>
      <linearGradient id="block" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5d636c" />
        <stop offset="0.5" stopColor="#454a52" />
        <stop offset="1" stopColor="#2b2f35" />
      </linearGradient>
      <linearGradient id="cover-plastic" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b3f46" />
        <stop offset="0.12" stopColor="#2a2d33" />
        <stop offset="0.7" stopColor="#1b1d22" />
        <stop offset="1" stopColor="#121317" />
      </linearGradient>
      <linearGradient id="cover-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
        <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="runner" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a1c20" />
        <stop offset="0.45" stopColor="#3a3e45" />
        <stop offset="0.6" stopColor="#4a4f57" />
        <stop offset="1" stopColor="#16181b" />
      </linearGradient>
      <radialGradient id="chrome" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.25" stopColor="#d5d9de" />
        <stop offset="0.6" stopColor="#7d838b" />
        <stop offset="1" stopColor="#3b3f45" />
      </radialGradient>
      <linearGradient id="cap-yellow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a86b00" />
        <stop offset="0.35" stopColor="#ffcc33" />
        <stop offset="0.55" stopColor="#ffe08a" />
        <stop offset="1" stopColor="#b57800" />
      </linearGradient>
      <linearGradient id="coolant" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff8fc7" stopOpacity="0.85" />
        <stop offset="1" stopColor="#c2185b" stopOpacity="0.9" />
      </linearGradient>
      <linearGradient id="translucent" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f5f5f0" stopOpacity="0.35" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.6" />
        <stop offset="1" stopColor="#d8d8d0" stopOpacity="0.3" />
      </linearGradient>
      <linearGradient id="oil-liquid" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a4b00" />
        <stop offset="0.35" stopColor="#e09612" />
        <stop offset="0.55" stopColor="#ffd36b" />
        <stop offset="0.75" stopColor="#d48700" />
        <stop offset="1" stopColor="#7a3f00" />
      </linearGradient>
      <linearGradient id="oil-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd56e" />
        <stop offset="0.4" stopColor="#e39a12" />
        <stop offset="1" stopColor="#8a4b00" />
      </linearGradient>

      {/* گالن روغن */}
      <linearGradient id="jug-body" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3b3f45" />
        <stop offset="0.12" stopColor="#6d737b" />
        <stop offset="0.28" stopColor="#a7adb5" />
        <stop offset="0.42" stopColor="#7d838b" />
        <stop offset="0.75" stopColor="#4c5157" />
        <stop offset="1" stopColor="#2a2d31" />
      </linearGradient>
      <linearGradient id="jug-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c3c8cf" />
        <stop offset="1" stopColor="#5f656d" />
      </linearGradient>
      <linearGradient id="label-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8c6a1f" />
        <stop offset="0.35" stopColor="#f2d27a" />
        <stop offset="0.55" stopColor="#fff1c1" />
        <stop offset="0.75" stopColor="#c9a24a" />
        <stop offset="1" stopColor="#7a5a14" />
      </linearGradient>
      <linearGradient id="label-dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d2026" />
        <stop offset="1" stopColor="#0d0f12" />
      </linearGradient>
      <mask id="jug-handle-hole">
        <rect x="-80" y="-20" width="220" height="280" fill="#fff" />
        <rect x="34" y="52" width="34" height="46" rx="14" fill="#000" />
      </mask>
      <clipPath id="jug-strip">
        <rect x="-44" y="70" width="9" height="150" rx="4.5" />
      </clipPath>
    </defs>
  );
}

/** موتور ۴ سیلندر — مختصات در فضای viewBox ۶۰۰×۶۰۰ صحنه */
export function RealisticEngine({ running }: { running: boolean }) {
  return (
    <g className={running ? "cc-engine-idle" : ""}>
      {/* سایه تماسی */}
      <ellipse cx="305" cy="548" rx="230" ry="20" fill="#000" opacity="0.45" filter="url(#soft-shadow)" />

      {/* بلوک سیلندر */}
      <path d="M150 380 L460 380 L478 404 L478 500 Q478 520 458 522 L170 522 Q150 520 148 500 L132 404 Z" fill="url(#block)" filter="url(#cast-metal)" />
      <path d="M150 380 L460 380 L478 404 L132 404 Z" fill="#6b717a" opacity="0.6" />
      {/* دنده‌های تقویتی بلوک */}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${178 + i * 62} 410 v100`} stroke="#000" strokeOpacity="0.28" strokeWidth="7" strokeLinecap="round" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={`h${i}`} d={`M${181 + i * 62} 410 v100`} stroke="#fff" strokeOpacity="0.08" strokeWidth="2" />
      ))}
      {/* کارتر روغن */}
      <path d="M176 520 H440 L428 552 Q424 560 412 560 H204 Q192 560 188 552 Z" fill="#2d3137" filter="url(#cast-metal)" />
      <path d="M176 520 H440" stroke="#000" strokeOpacity="0.5" strokeWidth="3" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle key={i} cx={192 + i * 33} cy="527" r="3.2" fill="url(#chrome)" />
      ))}
      <circle cx="420" cy="548" r="6" fill="url(#chrome)" stroke="#222" />

      {/* پولی و تسمه جلو موتور */}
      <path d="M106 338 L150 300 M106 430 L150 470 M150 300 Q180 380 150 470" stroke="#111" strokeWidth="10" fill="none" strokeLinecap="round" />
      <g transform="translate(104 384)">
        <circle r="52" fill="#16181b" />
        <circle r="46" fill="url(#chrome)" />
        <g className={running ? "cc-spin-fast" : ""} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} d="M-6 -40 L6 -40 L4 -14 L-4 -14 Z" fill="#555b63" transform={`rotate(${a})`} />
          ))}
          <circle r="40" fill="none" stroke="#2a2d32" strokeWidth="5" strokeDasharray="2 3" />
        </g>
        <circle r="13" fill="url(#chrome)" stroke="#2b2e33" strokeWidth="2" />
        <circle r="4" fill="#1b1d21" />
      </g>
      <g transform="translate(150 470)">
        <circle r="22" fill="url(#chrome)" stroke="#16181b" strokeWidth="5" />
        <circle r="6" fill="#222" />
      </g>

      {/* مانیفولد هوا (لوله‌های جلو) */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${205 + i * 62} 330 C ${200 + i * 62} 372, ${214 + i * 62} 378, ${212 + i * 62} 398`}
          stroke="url(#runner)"
          strokeWidth="30"
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <rect x="182" y="388" width="252" height="20" rx="6" fill="#26292e" />
      <rect x="182" y="388" width="252" height="5" rx="3" fill="#fff" opacity="0.08" />

      {/* سرسیلندر آلومینیومی */}
      <path d="M150 262 H462 Q474 262 476 274 L480 330 Q480 340 470 340 H142 Q132 340 132 330 L136 274 Q138 262 150 262 Z" fill="url(#alu)" filter="url(#cast-metal)" />
      <path d="M142 336 H472" stroke="#2b2f35" strokeWidth="4" opacity="0.7" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={152 + i * 28} cy="330" r="3.4" fill="url(#chrome)" stroke="#333" strokeWidth="0.6" />
      ))}

      {/* پوشش پلاستیکی موتور */}
      <path d="M178 206 Q182 192 198 190 H404 Q424 190 430 206 L446 268 Q448 282 434 284 H180 Q164 282 166 268 Z" fill="url(#cover-plastic)" filter="url(#plastic-grain)" />
      <path d="M178 206 Q182 192 198 190 H404 Q424 190 430 206 L446 268 Q448 282 434 284 H180 Q164 282 166 268 Z" fill="url(#cover-sheen)" />
      <path d="M190 212 H418 L430 262 H180 Z" fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="2" />
      <path d="M191 214 H417" stroke="#fff" strokeOpacity="0.12" strokeWidth="1.5" />
      {/* نوشته برجسته روی پوشش */}
      <text x="300" y="246" textAnchor="middle" fontSize="20" fontWeight="800" letterSpacing="5" fill="#0c0d10" fontFamily="ui-sans-serif, system-ui">
        CARSCARE
      </text>
      <text x="300" y="245" textAnchor="middle" fontSize="20" fontWeight="800" letterSpacing="5" fill="#8d939b" opacity="0.55" fontFamily="ui-sans-serif, system-ui">
        CARSCARE
      </text>
      <text x="300" y="266" textAnchor="middle" fontSize="9" letterSpacing="4" fill="#9aa0a8" opacity="0.6" fontFamily="ui-sans-serif, system-ui">
        2.0 TURBO · 16V
      </text>

      {/* منبع آب رادیاتور (نیمه‌شفاف) */}
      <g transform="translate(466 228)">
        <rect x="0" y="0" width="70" height="88" rx="12" fill="url(#translucent)" stroke="#d9d9d2" strokeOpacity="0.5" />
        <rect x="4" y="34" width="62" height="50" rx="9" fill="url(#coolant)" opacity="0.75" />
        <rect x="6" y="6" width="8" height="74" rx="4" fill="#fff" opacity="0.35" />
        <text x="50" y="30" fontSize="7" fill="#444" opacity="0.7">MAX</text>
        <rect x="22" y="-14" width="26" height="16" rx="4" fill="#1d1f23" />
        <rect x="24" y="-14" width="22" height="4" rx="2" fill="#4a4e55" />
        <path d="M0 70 C -20 80, -26 110, -10 130" stroke="#121315" strokeWidth="8" fill="none" />
      </g>

      {/* گیج روغن (دسته زرد) */}
      <path d="M214 300 L208 384" stroke="#2a2d32" strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

/** دسته زرد گیج روغن که آخر صحنه بیرون کشیده می‌شود (مبدأ: محل لوله) */
export function Dipstick() {
  return (
    <g>
      {/* میله فلزی با علامت MIN/MAX و لایه روغن */}
      <rect x="-2" y="0" width="4" height="120" fill="url(#chrome)" />
      <rect x="-2.2" y="78" width="4.4" height="42" fill="url(#oil-v)" opacity="0.95" />
      <rect x="-5" y="80" width="10" height="2" fill="#e5e7eb" />
      <rect x="-5" y="104" width="10" height="2" fill="#e5e7eb" />
      {/* دسته */}
      <path d="M-14 -4 Q-16 -30 0 -32 Q16 -30 14 -4 Z" fill="none" stroke="url(#cap-yellow)" strokeWidth="7" strokeLinejoin="round" />
      <rect x="-7" y="-6" width="14" height="10" rx="2" fill="url(#cap-yellow)" />
    </g>
  );
}

/** درپوش زرد روغن با نماد روغن‌دان (مبدأ: مرکز درپوش) */
export function OilCap() {
  return (
    <g>
      <ellipse cx="0" cy="8" rx="27" ry="9" fill="#000" opacity="0.35" filter="url(#ao)" />
      <rect x="-26" y="-14" width="52" height="20" rx="4" fill="url(#cap-yellow)" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={-23 + i * 5.6} y="-13" width="2.2" height="18" fill="#7a5200" opacity="0.45" />
      ))}
      <ellipse cx="0" cy="-14" rx="26" ry="8" fill="#ffd34d" />
      <ellipse cx="0" cy="-14" rx="26" ry="8" fill="url(#cover-sheen)" />
      {/* نماد روغن‌دان */}
      <g transform="translate(-10 -19) scale(0.55)" fill="#3b2a00">
        <path d="M6 10 h18 l8 -5 h6 l-14 13 h-18 z" />
        <rect x="10" y="5" width="6" height="5" />
        <circle cx="40" cy="13" r="2.2" />
      </g>
    </g>
  );
}

/** گالن ۴ لیتری روغن — نوک دهانه در مبدأ مختصات، بدنه پایین آن */
export function OilJug({ levelRef }: { levelRef?: Ref<SVGRectElement> }) {
  return (
    <g>
      {/* سایه نرم */}
      <rect x="-48" y="40" width="130" height="190" rx="22" fill="#000" opacity="0.35" filter="url(#soft-shadow)" />
      {/* گردن و دهانه */}
      <path d="M-11 0 H11 V22 Q11 26 15 28 L22 34 H-22 L-15 28 Q-11 26 -11 22 Z" fill="url(#jug-top)" />
      <rect x="-13" y="2" width="26" height="4" rx="2" fill="#8d939b" />
      <rect x="-13" y="9" width="26" height="3" rx="1.5" fill="#8d939b" />
      <ellipse cx="0" cy="0" rx="11" ry="3.5" fill="#1a1b1e" />
      <ellipse cx="0" cy="0" rx="7" ry="2.2" fill="#c98500" />
      {/* بدنه با سوراخ دسته */}
      <g mask="url(#jug-handle-hole)">
        <path d="M-50 44 Q-50 30 -34 30 H62 Q78 30 78 46 V214 Q78 230 62 230 H-34 Q-50 230 -50 214 Z" fill="url(#jug-body)" />
        <path d="M-50 44 Q-50 30 -34 30 H62 Q78 30 78 46 V60 H-50 Z" fill="url(#jug-top)" opacity="0.55" />
        {/* هایلایت براق پلاستیک */}
        <path d="M-40 64 Q-38 140 -40 214" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M70 64 V214" stroke="#000" strokeOpacity="0.3" strokeWidth="6" />
      </g>
      <rect x="34" y="52" width="34" height="46" rx="14" fill="none" stroke="#2a2d31" strokeWidth="2" />
      {/* نوار شفاف سطح روغن داخل گالن */}
      <rect x="-45" y="69" width="11" height="152" rx="5.5" fill="#1d1f22" />
      <g clipPath="url(#jug-strip)">
        <rect x="-44" y="70" width="9" height="150" fill="#f0eee6" opacity="0.25" />
        <rect ref={levelRef} x="-44" y="80" width="9" height="140" fill="url(#oil-v)" />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="-34" y={92 + i * 32} width="5" height="1.4" fill="#d1d5db" />
          <text x="-27" y={95 + i * 32} fontSize="6" fill="#d1d5db" fontFamily="ui-monospace, monospace">
            {4 - i}L
          </text>
        </g>
      ))}
      {/* برچسب */}
      <rect x="-14" y="104" width="86" height="110" rx="6" fill="url(#label-dark)" />
      <rect x="-14" y="104" width="86" height="4" fill="url(#label-gold)" />
      <rect x="-14" y="210" width="86" height="4" fill="url(#label-gold)" />
      <text x="29" y="127" textAnchor="middle" fontSize="10.5" fontWeight="900" letterSpacing="2" fill="url(#label-gold)" fontFamily="ui-sans-serif, system-ui">
        CARSCARE
      </text>
      <text x="29" y="138" textAnchor="middle" fontSize="6" letterSpacing="2.5" fill="#a3a8b0" fontFamily="ui-sans-serif, system-ui">
        PROFESSIONAL
      </text>
      <path d="M-6 146 H64" stroke="url(#label-gold)" strokeWidth="0.8" />
      <text x="29" y="167" textAnchor="middle" fontSize="19" fontWeight="900" fill="#fff" fontFamily="ui-sans-serif, system-ui">
        5W-30
      </text>
      <text x="29" y="180" textAnchor="middle" fontSize="6" letterSpacing="1.5" fill="#f2d27a" fontFamily="ui-sans-serif, system-ui">
        FULLY SYNTHETIC
      </text>
      <text x="29" y="191" textAnchor="middle" fontSize="5" letterSpacing="1" fill="#8b9098" fontFamily="ui-sans-serif, system-ui">
        API SP · ACEA C3
      </text>
      <text x="62" y="205" textAnchor="end" fontSize="9" fontWeight="800" fill="#d1d5db" fontFamily="ui-sans-serif, system-ui">
        4L
      </text>
      <rect x="-14" y="104" width="86" height="110" rx="6" fill="url(#cover-sheen)" />
    </g>
  );
}
