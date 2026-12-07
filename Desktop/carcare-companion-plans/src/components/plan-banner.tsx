import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { billingKey, fetchBillingStatus } from "@/lib/api";
import { daysUntil, formatJalali, formatNumber } from "@/lib/format";

/** Plan + usage strip shown on every dashboard page, with an upgrade invitation. */
export function PlanBanner() {
  const { data } = useQuery({
    queryKey: billingKey,
    queryFn: fetchBillingStatus,
    staleTime: 30_000,
  });
  if (!data) return null;
  const { plan, usage, open_order } = data;
  const daysLeft = plan.expires_at ? daysUntil(plan.expires_at.slice(0, 10)) : null;
  return (
    <div
      className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border bg-background p-4 text-sm"
      data-testid="plan-banner"
    >
      <span>
        پلن: <strong>{plan.name}</strong>
      </span>
      <span>
        خودرو {formatNumber(usage.vehicles)} از{" "}
        {plan.max_vehicles === null ? "نامحدود" : formatNumber(plan.max_vehicles)}
      </span>
      <span>
        سرویس {formatNumber(usage.services)} از{" "}
        {plan.max_services === null ? "نامحدود" : formatNumber(plan.max_services)}
      </span>
      {!plan.reminders && <span className="text-amber-700">یادآور: قفل</span>}
      {plan.expires_at && (
        <span className={daysLeft !== null && daysLeft <= 3 ? "font-bold text-destructive" : ""}>
          اعتبار تا {formatJalali(plan.expires_at.slice(0, 10))}
        </span>
      )}
      {open_order && (
        <Link to="/checkout" search={{ order: open_order.id }} className="text-primary underline">
          {open_order.status === "submitted" ? "پرداخت در انتظار تأیید" : "تکمیل پرداخت"}
        </Link>
      )}
      <Link
        to="/billing"
        className="ms-auto inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 font-medium text-primary-foreground"
      >
        <Sparkles className="size-4" />
        {plan.is_paid ? "تمدید / ارتقا" : "ارتقای پلن"}
      </Link>
    </div>
  );
}
