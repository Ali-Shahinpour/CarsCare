import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchPlans, plansKey, type Plan } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { MONTH_LABELS } from "@/lib/plan-intent";
import { cn } from "@/lib/utils";

/**
 * Pricing cards. The free card triggers onFree; each paid card has its own month selector
 * and triggers onPaid(planId, months). Prices come from the server.
 */
export function PlanPicker({
  onFree,
  onPaid,
  freeLabel = "پلن رایگان",
  paidLabel = "انتخاب و ادامه",
  hideFree = false,
  currentPlanId,
  busy = false,
}: {
  onFree?: () => void;
  onPaid: (planId: string, months: number) => void;
  freeLabel?: string;
  paidLabel?: string;
  hideFree?: boolean;
  currentPlanId?: string;
  busy?: boolean;
}) {
  const query = useQuery({ queryKey: plansKey, queryFn: fetchPlans, staleTime: 5 * 60_000 });
  if (query.isLoading)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  if (query.error || !query.data)
    return (
      <p className="py-6 text-center text-sm text-destructive">
        دریافت پلن‌ها انجام نشد. صفحه را دوباره بارگذاری کنید.
      </p>
    );
  const plans = query.data.plans.filter((p) => !(hideFree && p.id === "free"));
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        plans.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          months={query.data.months}
          currency={query.data.currency}
          onFree={onFree}
          onPaid={onPaid}
          freeLabel={freeLabel}
          paidLabel={paidLabel}
          isCurrent={currentPlanId === plan.id}
          busy={busy}
        />
      ))}
    </div>
  );
}

function limitText(n: number | null, unit: string) {
  return n === null ? `${unit} نامحدود` : `حداکثر ${formatNumber(n)} ${unit}`;
}

function PlanCard({
  plan,
  months,
  currency,
  onFree,
  onPaid,
  freeLabel,
  paidLabel,
  isCurrent,
  busy,
}: {
  plan: Plan;
  months: number[];
  currency: string;
  onFree: (() => void) | undefined;
  onPaid: (planId: string, months: number) => void;
  freeLabel: string;
  paidLabel: string;
  isCurrent: boolean;
  busy: boolean;
}) {
  const [selected, setSelected] = useState<number>(months[0] ?? 1);
  const isFree = plan.id === "free";
  const total = plan.prices[String(selected)] ?? plan.monthly_price * selected;
  return (
    <Card
      className={cn(
        "flex flex-col rounded-3xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_25px_60px_-20px_rgba(34,211,238,0.45)]",
        plan.popular && "cc-glow-border border-primary/60 shadow-lg lg:scale-[1.03]",
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">{plan.name}</CardTitle>
          {plan.popular && <Badge>محبوب</Badge>}
          {isCurrent && <Badge variant="secondary">پلن فعلی</Badge>}
        </div>
        <p className="mt-2 text-2xl font-extrabold">
          {isFree ? "رایگان" : formatNumber(plan.monthly_price)}
          {!isFree && (
            <span className="ms-1 text-xs font-normal text-muted-foreground">{currency} / ماه</span>
          )}
        </p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <ul className="grid gap-2 text-sm">
          <li className="flex gap-2">
            <Check className="size-4 text-primary" />
            {limitText(plan.max_vehicles, "خودرو")}
          </li>
          <li className="flex gap-2">
            <Check className="size-4 text-primary" />
            {limitText(plan.max_services, "سرویس")}
          </li>
          <li className={cn("flex gap-2", !plan.reminders && "text-muted-foreground line-through")}>
            <Check className="size-4 text-primary" />
            یادآور سرویس
          </li>
          {plan.features
            .filter((f) => !/خودرو|سرویس|یادآور/.test(f) || plan.id === "fleet")
            .slice(0, 3)
            .map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="size-4 text-primary" />
                {f}
              </li>
            ))}
        </ul>
        <div className="mt-auto grid gap-3">
          {!isFree && (
            <>
              <div
                className="grid grid-cols-4 gap-1"
                role="radiogroup"
                aria-label={`مدت پلن ${plan.name}`}
              >
                {months.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={selected === m}
                    onClick={() => setSelected(m)}
                    className={cn(
                      "rounded-lg border px-1 py-2 text-xs font-medium",
                      selected === m
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background",
                    )}
                  >
                    {MONTH_LABELS[m] ?? `${m} ماه`}
                  </button>
                ))}
              </div>
              <p className="text-center text-sm">
                مبلغ قابل پرداخت: <strong>{formatNumber(total)}</strong> {currency}
              </p>
            </>
          )}
          {isFree ? (
            onFree ? (
              <Button variant="outline" onClick={onFree} disabled={busy}>
                {freeLabel}
              </Button>
            ) : null
          ) : (
            <Button onClick={() => onPaid(plan.id, selected)} disabled={busy}>
              {paidLabel}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
