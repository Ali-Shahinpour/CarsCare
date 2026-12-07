import { toGregorian, toJalaali } from "jalaali-js";

export function toPersianDigits(value: number | string): string {
  const str = String(value);
  return str.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}
// تاریخ امروز به فرمت شمسی (1403/08/25)
export function todayJalali(): string {
  const now = new Date();
  const { jy, jm, jd } = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

// تبدیل تاریخ میلادی ISO (مثل 2024-11-15) به رشته عددی شمسی (مثل 1403/08/25)
export function toJalaliString(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const clean = isoDate.slice(0, 10);
  const parts = clean.split("-").map(Number);
  const gy = parts[0];
  const gm = parts[1];
  const gd = parts[2];

  if (
    gy == null ||
    gm == null ||
    gd == null ||
    Number.isNaN(gy) ||
    Number.isNaN(gm) ||
    Number.isNaN(gd)
  ) {
    return "";
  }

  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("fa-IR").format(value);
}

export function formatKm(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${formatNumber(value)} کیلومتر`;
}

export function formatCost(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${formatNumber(value)} تومان`;
}

const jalaliFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO date (YYYY-MM-DD) as a Persian (Jalali) date. */
export function formatJalali(value: string | null | undefined): string {
  if (!value) return "—";
  const iso = value.length === 10 ? `${value}T00:00:00Z` : value;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return jalaliFormatter.format(date);
}

/** Converts Jalali string (YYYY/MM/DD) to ISO Gregorian date (YYYY-MM-DD) */
// تبدیل تاریخ شمسی ورودی به ISO میلادی برای ذخیره در دیتابیس
export function parseJalaliToIso(value: string): string | null {
  const clean = value.trim();
  if (!clean) return null;

  // تبدیل ارقام فارسی به انگلیسی
  const faDigits = "۰۱۲۳۴۵۶۷۸۹";
  const normalized = clean.replace(/[۰-۹]/g, (w) => String(faDigits.indexOf(w)));

  const parts = normalized.split(/[-/]/).map((p) => parseInt(p, 10));

  if (parts.length !== 3 || parts.some((n) => isNaN(n))) {
    return null;
  }

  const [jy, jm, jd] = parts;

  // چک کردن قطعی بودن تایپ اعداد برای رضایت TypeScript
  if (jy === undefined || jm === undefined || jd === undefined) {
    return null;
  }

  // اعتبارسنجی اولیه ماه و روز
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) {
    return null;
  }

  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  const pad = (n: number) => String(n).padStart(2, "0");

  return `${gy}-${pad(gm)}-${pad(gd)}`;
}

export function todayIso(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function daysUntil(value: string | null | undefined): number | null {
  if (!value) return null;
  const target = new Date(`${value.slice(0, 10)}T00:00:00Z`).getTime();
  const today = new Date(`${todayIso()}T00:00:00Z`).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function relativeDayLabel(value: string | null | undefined): string {
  const days = daysUntil(value);
  if (days == null) return "نامشخص";
  if (days === 0) return "امروز";
  if (days > 0) return `${toPersianDigits(days)} روز باقی‌مانده`;
  return `${toPersianDigits(Math.abs(days))} روز گذشته`;
}
