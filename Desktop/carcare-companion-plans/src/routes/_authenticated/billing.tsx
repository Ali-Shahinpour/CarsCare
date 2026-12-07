import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PlanPicker } from "@/components/plan-picker";
import { ErrorState, LoadingState } from "@/components/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { billingKey, createOrder, fetchBillingStatus, fetchOrders } from "@/lib/api";
import { formatJalali, formatNumber } from "@/lib/format";
import { MONTH_LABELS } from "@/lib/plan-intent";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [{ title: "اشتراک و ارتقا | مراقب خودرو" }] }),
  component: BillingPage,
});

const STATUS: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  submitted: "در انتظار تأیید مدیر",
  approved: "تأیید شده",
  rejected: "رد شده",
  cancelled: "لغو شده",
};

function BillingPage() {
  const navigate = useNavigate();
  const status = useQuery({ queryKey: billingKey, queryFn: fetchBillingStatus });
  const orders = useQuery({ queryKey: ["billing", "orders"], queryFn: fetchOrders });
  const create = useMutation({
    mutationFn: ({ plan, months }: { plan: string; months: number }) => createOrder(plan, months),
    onSuccess: ({ order }) => navigate({ to: "/checkout", search: { order: order.id } }),
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <AppShell title="اشتراک و ارتقا" description="پلن فعلی، تمدید و ارتقای حساب">
      {status.isLoading ? (
        <LoadingState />
      ) : status.error || !status.data ? (
        <ErrorState
          message={(status.error as Error)?.message ?? "خطا"}
          onRetry={() => status.refetch()}
        />
      ) : (
        <div className="grid gap-6">
          <Card className="rounded-2xl">
            <CardContent className="flex flex-wrap items-center gap-4 p-5 text-sm">
              <span>
                پلن فعلی: <strong>{status.data.plan.name}</strong>
              </span>
              {status.data.plan.expires_at && (
                <span>
                  اعتبار تا:{" "}
                  <strong>{formatJalali(status.data.plan.expires_at.slice(0, 10))}</strong>
                </span>
              )}
              <span>
                خودرو: {formatNumber(status.data.usage.vehicles)} /{" "}
                {status.data.plan.max_vehicles === null
                  ? "نامحدود"
                  : formatNumber(status.data.plan.max_vehicles)}
              </span>
              <span>
                سرویس: {formatNumber(status.data.usage.services)} /{" "}
                {status.data.plan.max_services === null
                  ? "نامحدود"
                  : formatNumber(status.data.plan.max_services)}
              </span>
              <span>یادآور: {status.data.plan.reminders ? "فعال" : "غیرفعال"}</span>
            </CardContent>
          </Card>
          {status.data.plan.is_paid && (
            <p className="text-xs text-muted-foreground">
              پس از پایان مدت، اگر تمدید نکنید حساب خودکار به پلن رایگان برمی‌گردد (اطلاعات حذف
              نمی‌شود، فقط افزودن مورد جدید و یادآورها محدود می‌شود).
            </p>
          )}
          {status.data.open_order && (
            <Alert>
              <AlertDescription>
                سفارش باز: {status.data.open_order.plan_name} —{" "}
                {MONTH_LABELS[status.data.open_order.months]} (
                {STATUS[status.data.open_order.status]}).{" "}
                <Link
                  to="/checkout"
                  search={{ order: status.data.open_order.id }}
                  className="text-primary underline"
                >
                  مشاهده صفحه پرداخت
                </Link>
              </AlertDescription>
            </Alert>
          )}
          <PlanPicker
            hideFree
            currentPlanId={status.data.plan.id}
            busy={create.isPending}
            paidLabel={status.data.plan.is_paid ? "تمدید / تغییر پلن" : "ارتقا و پرداخت"}
            onPaid={(plan, months) => create.mutate({ plan, months })}
          />
          {(orders.data?.length ?? 0) > 0 && (
            <div className="grid gap-2">
              <h2 className="font-bold">سفارش‌های من</h2>
              {orders.data!.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border bg-background p-3 text-sm"
                >
                  <span>
                    {o.plan_name} — {MONTH_LABELS[o.months]}
                  </span>
                  <span>{formatNumber(o.amount)} تومان</span>
                  <Badge variant="secondary">{STATUS[o.status] ?? o.status}</Badge>
                  {(o.status === "pending_payment" || o.status === "submitted") && (
                    <Link
                      to="/checkout"
                      search={{ order: o.id }}
                      className="text-primary underline"
                    >
                      جزئیات
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
