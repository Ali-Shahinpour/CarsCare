import { useEffect, useRef, useState } from "react";
import { toPersianDigits } from "@/lib/format";
import { LottieSlot } from "@/components/lottie-slot";

/** بدنه سدان (نمای کنار) — جلوی خودرو سمت راست؛ عرض ۱۱۲ */
export function Sedan({ color, id }: { color: [string, string]; id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color[0]} />
          <stop offset="0.55" stopColor={color[1]} />
          <stop offset="1" stopColor="#111" />
        </linearGradient>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cfe8ff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#3b4a5c" stopOpacity="0.95" />
        </linearGradient>
        <radialGradient id={`rim-${id}`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#f3f4f6" />
          <stop offset="0.6" stopColor="#9ca3af" />
          <stop offset="1" stopColor="#4b5563" />
        </radialGradient>
      </defs>
      <ellipse cx="56" cy="42" rx="52" ry="4" fill="#000" opacity="0.28" />
      <path
        d="M4 31 Q3 25 9 23 L20 20 Q24 18 30 14 L42 7 Q47 4 55 4 L74 4 Q82 4 88 10 L96 17 Q106 18 109 23 L110 31 Q110 35 106 35 L8 35 Q4 35 4 31 Z"
        fill={`url(#body-${id})`}
      />
      {/* شیشه‌ها */}
      <path d="M33 16 L44 9 Q48 7 54 7 L60 7 L60 17 Z" fill={`url(#glass-${id})`} />
      <path d="M63 7 L74 7 Q80 7 85 12 L90 17 L63 17 Z" fill={`url(#glass-${id})`} />
      {/* خط بدنه و هایلایت */}
      <path d="M10 25 H106" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
      <path d="M44 6 Q50 5 58 5" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" />
      {/* چراغ‌ها */}
      <rect x="102" y="21" width="7" height="3.5" rx="1.5" fill="#fef3c7" />
      <rect x="4" y="22" width="5" height="3.5" rx="1.5" fill="#ef4444" />
      {/* دستگیره */}
      <rect x="66" y="20" width="6" height="1.5" rx="0.75" fill="#000" opacity="0.4" />
      {/* چرخ‌ها */}
      {[27, 88].map((x) => (
        <g key={x}>
          <circle cx={x} cy="35" r="9.5" fill="#111" />
          <circle cx={x} cy="35" r="5.5" fill={`url(#rim-${id})`} />
          <circle cx={x} cy="35" r="1.6" fill="#374151" />
        </g>
      ))}
    </g>
  );
}

/** تصادف دو خودرو؛ سپر بیمه پایین می‌آید و خودروها ترمیم می‌شوند — حلقه بی‌پایان */
export function InsuranceCrashAnimation() {
  return (
    <svg viewBox="0 0 320 130" className="w-full" role="img" aria-label="بیمه در تصادف به کمک می‌آید">
      <defs>
        <radialGradient id="flash" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.4" stopColor="#fbbf24" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* جاده */}
      <rect x="0" y="102" width="320" height="22" fill="#3f444c" />
      <g className="cc-road-dash">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={i * 32} y="112" width="16" height="2" rx="1" fill="#e5e7eb" opacity="0.7" />
        ))}
      </g>

      <g className="cc-crash-shake">
        <g className="cc-car-left">
          <g transform="translate(20 66)">
            <Sedan id="a" color={["#60a5fa", "#1d4ed8"]} />
            <path className="cc-dent" d="M104 14 l4 6 -3 4 4 5" stroke="#0b1220" strokeWidth="1.6" fill="none" />
          </g>
        </g>
        <g className="cc-car-right">
          <g transform="translate(300 66) scale(-1 1)">
            <Sedan id="b" color={["#f87171", "#b91c1c"]} />
            <path className="cc-dent" d="M104 14 l4 6 -3 4 4 5" stroke="#0b1220" strokeWidth="1.6" fill="none" />
          </g>
        </g>
      </g>

      {/* برخورد */}
      <g className="cc-impact" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <circle cx="160" cy="84" r="26" fill="url(#flash)" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M160 84 l0 -22" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 160 84)`} />
        ))}
      </g>

      {/* سپر بیمه */}
      <g className="cc-shield">
        <circle cx="160" cy="40" r="30" fill="#34d399" opacity="0.18" className="cc-shield-glow" />
        <path d="M160 14 L182 22 V40 Q182 58 160 68 Q138 58 138 40 V22 Z" fill="url(#shield)" stroke="#a7f3d0" strokeWidth="1.5" />
        <path d="M150 40 l7 7 l13 -14" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* جرقه‌های ترمیم */}
      <g className="cc-repair">
        {[[120, 70], [200, 72], [150, 60], [176, 92]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${(y ?? 0) - 6} L${(x ?? 0) + 2} ${(y ?? 0) - 1} L${(x ?? 0) + 7} ${y} L${(x ?? 0) + 2} ${(y ?? 0) + 1} L${x} ${(y ?? 0) + 6} L${(x ?? 0) - 2} ${(y ?? 0) + 1} L${(x ?? 0) - 7} ${y} L${(x ?? 0) - 2} ${(y ?? 0) - 1} Z`} fill="#a7f3d0" />
        ))}
      </g>
    </svg>
  );
}

/** خودرو از گیت معاینه فنی عبور می‌کند، اسکن می‌شود و تأیید می‌گیرد */
export function InspectionAnimation() {
  return (
    <svg viewBox="0 0 320 130" className="w-full" role="img" aria-label="معاینه فنی خودرو">
      <rect x="0" y="102" width="320" height="22" fill="#3f444c" />
      <g className="cc-road-dash">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={i * 32} y="112" width="16" height="2" rx="1" fill="#e5e7eb" opacity="0.7" />
        ))}
      </g>
      {/* گیت پشت */}
      <rect x="140" y="18" width="8" height="86" rx="2" fill="#6b7280" />
      <rect x="140" y="18" width="62" height="10" rx="3" fill="#4b5563" />
      <text x="171" y="26" textAnchor="middle" fontSize="6.5" fill="#e5e7eb">
        معاینه فنی
      </text>
      <g className="cc-inspect-car">
        <g transform="translate(-10 66)">
          <Sedan id="c" color={["#d1d5db", "#4b5563"]} />
        </g>
      </g>
      {/* لیزر اسکن */}
      <g className="cc-scan">
        <rect x="150" y="28" width="46" height="3" fill="#38bdf8" opacity="0.95" />
        <rect x="150" y="31" width="46" height="70" fill="url(#scan-fade)" opacity="0.35" />
      </g>
      <defs>
        <linearGradient id="scan-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* گیت جلو */}
      <rect x="196" y="18" width="8" height="86" rx="2" fill="#9ca3af" />
      {/* چک‌لیست */}
      <g transform="translate(286 30)" fontSize="8" fill="#e5e7eb" style={{ direction: "rtl" }}>
        {["ترمز", "دود", "چراغ‌ها"].map((t, i) => (
          <g key={t} transform={`translate(0 ${i * 16})`}>
            <rect width="12" height="12" rx="3" fill="#1f2937" stroke="#4b5563" />
            <path className={`cc-tick cc-tick-${i}`} d="M2.5 6.5 l2.5 2.5 l5 -6" stroke="#34d399" strokeWidth="2" fill="none" strokeLinecap="round" />
            <text x="-5" y="9.5" fill="currentColor" className="fill-foreground">{t}</text>
          </g>
        ))}
      </g>
      <g className="cc-pass">
        <rect x="226" y="80" width="70" height="18" rx="9" fill="#065f46" stroke="#34d399" />
        <text x="261" y="92.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#a7f3d0">
          قبول شد ✓
        </text>
      </g>
    </svg>
  );
}

/** سند به داخل پوشه پرواز می‌کند (برای سایر پیوست‌ها) */
export function DocumentAnimation() {
  return (
    <svg viewBox="0 0 320 130" className="w-full" role="img" aria-label="بارگذاری مدرک">
      <g className="cc-doc-fly">
        <rect x="60" y="30" width="44" height="56" rx="5" fill="#f9fafb" stroke="#d1d5db" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x="68" y={42 + i * 9} width={i === 3 ? 18 : 28} height="3" rx="1.5" fill="#9ca3af" />
        ))}
      </g>
      <path d="M200 50 h26 l8 8 h40 v48 h-74 z" fill="#f59e0b" />
      <path d="M200 64 h74 v42 h-74 z" fill="#fbbf24" />
      <path d="M232 76 v18 M224 86 l8 8 l8 -8" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export type UploadKind = "insurance" | "inspection" | "document";

const CAPTIONS: Record<UploadKind, string[]> = {
  insurance: ["در حال بارگذاری بیمه‌نامه…", "تصادف؟ نگران نباشید…", "بیمه به کمک می‌آید ✓"],
  inspection: ["در حال بارگذاری برگه معاینه فنی…", "بررسی ترمز، دود و چراغ‌ها…", "خودروی شما قبول شد ✓"],
  document: ["در حال بارگذاری مدرک…", "تقریباً تمام است…"],
};

/** پنل آپلود: انیمیشن متناسب با نوع مدرک + درصد واقعی پیشرفت */
export function UploadProgressPanel({ kind, percent }: { kind: UploadKind; percent: number }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const captions = CAPTIONS[kind];
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % captions.length), 1400);
    return () => clearInterval(t);
  }, [captions.length]);

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border bg-gradient-to-b from-muted/40 to-muted/10 p-3">
      <div className="mx-auto max-w-sm">
        <LottieSlot
          src={`/lottie/${kind === "insurance" ? "insurance" : kind === "inspection" ? "inspection" : "upload"}.json`}
          className="aspect-[32/13] w-full"
          fallback={kind === "insurance" ? <InsuranceCrashAnimation /> : kind === "inspection" ? <InspectionAnimation /> : <DocumentAnimation />}
        />
      </div>
      <p key={i} className="cc-fade-in mt-1 text-center text-sm font-medium">
        {captions[i]}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-sky-500 transition-[width] duration-300"
          style={{ width: `${Math.max(4, percent)}%` }}
        />
      </div>
      <p className="mt-1 text-center font-display tabular-nums text-xs text-muted-foreground">{toPersianDigits(percent)}٪</p>
    </div>
  );
}

export function uploadKindFor(title: string): UploadKind {
  if (/بیمه|ثالث|بدنه/.test(title)) return "insurance";
  if (/معاینه/.test(title)) return "inspection";
  return "document";
}

/** لودر صفحه: خودرو در جاده حرکت می‌کند */
export function CarLoader() {
  return (
    <svg viewBox="0 0 160 60" className="h-12 w-32" aria-hidden="true">
      <rect x="0" y="48" width="160" height="10" rx="3" fill="currentColor" opacity="0.12" />
      <g className="cc-road-dash">
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={i * 32} y="52" width="14" height="2" rx="1" fill="currentColor" opacity="0.45" />
        ))}
      </g>
      <g className="cc-car-bob">
        <g transform="translate(24 9) scale(0.95)">
          <Sedan id="loader" color={["#7dd3fc", "#0369a1"]} />
        </g>
      </g>
    </svg>
  );
}
