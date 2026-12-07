import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchAdminOrders, reviewOrder, type AdminOrder } from "@/lib/api";
import { formatJalali, formatNumber } from "@/lib/format";
import { MONTH_LABELS } from "@/lib/plan-intent";

export const Route = createFileRoute("/_authenticated/admin")({
  // UI guard only; the server rejects non-admins on every /api/admin call.
  beforeLoad: ({ context }) => {
    const user = (context as { user?: { role?: string } }).user;
    if (user?.role !== "admin") throw redirect({ to: "/dashboard" });
  },
  head: () => ({ meta: [{ title: "پنل مدیریت پرداخت‌ها | مراقب خودرو" }] }),
  component: AdminPage,
});

const TABS = [
  ["submitted", "در انتظار تطبیق"],
  ["pending_payment", "پرداخت‌نشده"],
  ["approved", "تأییدشده"],
  ["rejected", "ردشده"],
  ["all", "همه"],
] as const;

function AdminPage() {
  const [status, setStatus] = useState<string>("submitted");
  const query = useQuery({
    queryKey: ["admin", "orders", status],
    queryFn: () => fetchAdminOrders(status),
  });
  return (
    <AppShell
      title="مدیریت پرداخت‌ها"
      description="واریزها را با صورت‌حساب بانک تطبیق دهید و پلن را فعال کنید."
    >
      <Tabs value={status} onValueChange={setStatus} className="mb-4">
        <TabsList className="flex-wrap">
          {TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="موردی نیست" description="سفارشی با این وضعیت وجود ندارد." />
      ) : (
        <div className="grid gap-3">
          {query.data!.map((o) => (
            <OrderRow key={o.id} order={o} />
          ))}
        </div>
      )}
    </AppShell>
  );
}

function OrderRow({ order }: { order: AdminOrder }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const review = useMutation({
    mutationFn: (op: "approve" | "reject") => reviewOrder(order.id, op, note.trim() || null),
    onSuccess: (res) => {
      toast.success(
        res.status === "approved"
          ? `پلن فعال شد تا ${formatJalali(res.subscription?.expires_at.slice(0, 10) ?? "")}`
          : "پرداخت رد شد.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const reviewable = order.status === "submitted" || order.status === "pending_payment";
  return (
    <Card className="rounded-2xl">
      <CardContent className="grid gap-2 p-4 text-sm">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <span>
            <strong>{order.full_name ?? "—"}</strong> <span dir="ltr">{order.email}</span>{" "}
            <span dir="ltr">{order.phone ?? ""}</span>
          </span>
          <span>
            پلن {order.plan_name} — {MONTH_LABELS[order.months]}
          </span>
          <span className="font-bold">{formatNumber(order.amount)} تومان</span>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground">
          <span>
            پیگیری: <span dir="ltr">{order.tracking_code ?? "—"}</span>
          </span>
          <span>
            ۴ رقم آخر کارت: <span dir="ltr">{order.card_last4 ?? "—"}</span>
          </span>
          <span>واریزکننده: {order.payer_name ?? "—"}</span>
          <span>زمان واریز (اعلامی): {order.paid_at ?? "—"}</span>
          <span>ثبت: {formatJalali((order.submitted_at ?? order.created_at).slice(0, 10))}</span>
          {order.admin_note && <span>یادداشت: {order.admin_note}</span>}
        </div>
        {reviewable && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="max-w-xs"
              placeholder="یادداشت (برای رد الزامی)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button size="sm" disabled={review.isPending} onClick={() => review.mutate("approve")}>
              تأیید واریز و فعال‌سازی
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={review.isPending}
              onClick={() => review.mutate("reject")}
            >
              رد
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
