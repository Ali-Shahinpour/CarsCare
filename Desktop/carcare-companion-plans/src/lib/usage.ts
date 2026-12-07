import type { MaintenanceRecord, Vehicle } from "@/lib/api";

export type UsageEstimate = {
  /** میانگین کارکرد روزانه (کیلومتر) یا null اگر داده کافی نباشد */
  kmPerDay: number | null;
  /** کیلومتر تخمینی امروز */
  estimatedMileage: number;
  basis: "two_services" | "odometer" | "none";
};

const DAY = 24 * 60 * 60 * 1000;
const toTime = (d: string) => new Date(`${d.slice(0, 10)}T00:00:00Z`).getTime();

/**
 * تخمین میزان مصرف خودرو بر اساس دو سرویس آخرِ دارای کیلومتر
 * (همان منطق api/lib/usage.php که برای ارسال پیامک استفاده می‌شود).
 */
export function estimateUsage(vehicle: Vehicle, records: MaintenanceRecord[]): UsageEstimate {
  const withKm = records
    .filter((r) => r.vehicle_id === vehicle.id && r.mileage != null && r.mileage > 0)
    .sort((a, b) => toTime(b.service_date) - toTime(a.service_date) || (b.mileage ?? 0) - (a.mileage ?? 0));

  const current = vehicle.current_mileage ?? 0;
  let rate: number | null = null;
  let basis: UsageEstimate["basis"] = "none";
  const latest = withKm[0];

  if (latest) {
    for (const prev of withKm.slice(1)) {
      const days = (toTime(latest.service_date) - toTime(prev.service_date)) / DAY;
      const km = (latest.mileage ?? 0) - (prev.mileage ?? 0);
      if (days >= 3 && km > 0) {
        rate = km / days;
        basis = "two_services";
        break;
      }
    }
    if (rate === null && current > (latest.mileage ?? 0) && vehicle.updated_at) {
      const days = (toTime(vehicle.updated_at) - toTime(latest.service_date)) / DAY;
      if (days >= 3) {
        rate = (current - (latest.mileage ?? 0)) / days;
        basis = "odometer";
      }
    }
  }
  if (rate !== null) rate = Math.min(Math.max(rate, 0), 800);

  let estimatedMileage = current;
  if (rate !== null && latest) {
    const since = Math.max(0, (Date.now() - toTime(latest.service_date)) / DAY);
    estimatedMileage = Math.max(current, Math.round((latest.mileage ?? 0) + rate * since));
  }
  return { kmPerDay: rate, estimatedMileage, basis };
}

/** چند روز دیگر خودرو به کیلومتر هدف می‌رسد (بر اساس تخمین مصرف) */
export function daysToMileage(target: number, usage: UsageEstimate): number | null {
  if (!usage.kmPerDay) return null;
  return Math.round((target - usage.estimatedMileage) / usage.kmPerDay);
}
