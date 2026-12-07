// Remembers the paid plan a visitor chose on the landing page until they are signed in,
// so that after registration/login they land on the payment page for that plan.
import { ALLOWED_MONTHS } from "@/lib/api";

const KEY = "carscare-plan-intent";
export type PlanIntent = { plan_id: string; months: number };

export function isValidMonths(value: unknown): value is (typeof ALLOWED_MONTHS)[number] {
  return ALLOWED_MONTHS.includes(Number(value) as (typeof ALLOWED_MONTHS)[number]);
}

export function parseIntent(plan: unknown, months: unknown): PlanIntent | null {
  if (typeof plan !== "string" || !plan || plan === "free") return null;
  if (!isValidMonths(months)) return null;
  return { plan_id: plan, months: Number(months) };
}

export function savePlanIntent(intent: PlanIntent | null): void {
  try {
    if (intent) sessionStorage.setItem(KEY, JSON.stringify(intent));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

export function readPlanIntent(): PlanIntent | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<PlanIntent>;
    return parseIntent(v.plan_id, v.months);
  } catch {
    return null;
  }
}

export const MONTH_LABELS: Record<number, string> = {
  1: "۱ ماه",
  3: "۳ ماه",
  6: "۶ ماه",
  12: "۱۲ ماه",
};
