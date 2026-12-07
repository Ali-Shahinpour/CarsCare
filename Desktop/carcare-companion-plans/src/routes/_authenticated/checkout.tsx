import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Copy, CreditCard, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ErrorState, LoadingState } from "@/components/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { billingKey, cancelOrder, fetchOrder, submitPayment } from "@/lib/api";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { MONTH_LABELS } from "@/lib/plan-intent";

export const Route = createFileRoute("/_authenticated/checkout")({
  validateSearch: (search: Record<string, unknown>): { order: string } => ({
    order: typeof search["order"] === "string" ? search["order"] : "",
  }),
  head: () => ({ meta: [{ title: "پرداخت | مراقب خودرو" }] }),
  component: CheckoutPage,
});

function groupCard(n: string) {
  return n.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1-");
}

function CheckoutPage() {
  const { order: orderId } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["billing", "order", orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: orderId !== "",
  });
  const [tracking, setTracking] = useState("");
  const [last4, setLast4] = useState("");
  const [payer, setPayer] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () =>
      submitPayment(orderId, {
        tracking_code: tracking.trim(),
        card_last4: last4.trim(),
        payer_name: payer.trim() || null,
        paid_at: paidAt.trim() || null,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(["billing", "order", orderId], data);
      void queryClient.invalidateQueries({ queryKey: billingKey });
      toast.success("اعلام پرداخت ثبت شد.");
    },
    onError: (e) => setError((e as Error).message),
  });
  const cancel = useMutation({
    mutationFn: () => cancelOrder(orderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: billingKey });
      navigate({ to: "/billing" });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (!orderId)
    return (
      <AppShell title="پرداخت">
        <ErrorState message="سفارشی انتخاب نشده است." />
        <Button asChild className="mt-4">
          <Link to="/billing">انتخاب پلن</Link>
        </Button>
      </AppShell>
    );

  return (
    <AppShell
      title="پرداخت و فعال‌سازی پلن"
      description="کارت‌به‌کارت کنید و پرداخت را اعلام کنید."
    >
      {query.isLoading ? (
        <LoadingState />
      ) : query.error || !query.data ? (
        <ErrorState
          message={(query.error as Error)?.message ?? "سفارش پیدا نشد."}
          onRetry={() => query.refetch()}
        />
      ) : (
        (() => {
          const { order, payment } = query.data;
          return (
            <div className="mx-auto grid max-w-2xl gap-6">
              <Card className="rounded-2xl">
                <CardHeader>
                  <CardTitle className="text-base">خلاصه سفارش</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 text-sm">
                  <p>
                    پلن: <strong>{order.plan_name}</strong>
                  </p>
                  <p>
                    مدت: <strong>{MONTH_LABELS[order.months] ?? `${order.months} ماه`}</strong>
                  </p>
                  <p className="text-lg">
                    مبلغ قابل پرداخت: <strong>{formatNumber(order.amount)} تومان</strong>
                  </p>
                </CardContent>
              </Card>

              {order.status === "approved" ? (
                <Alert>
                  <CheckCircle2 className="size-4" />
                  <AlertDescription>
                    پرداخت تأیید و پلن شما فعال شد.{" "}
                    <Link to="/dashboard" className="text-primary underline">
                      رفتن به داشبورد
                    </Link>
                  </AlertDescription>
                </Alert>
              ) : order.status === "rejected" ? (
                <Alert variant="destructive">
                  <XCircle className="size-4" />
                  <AlertDescription>
                    واریز تطبیق داده نشد{order.admin_note ? `: ${order.admin_note}` : "."}{" "}
                    <Link to="/billing" className="underline">
                      سفارش جدید
                    </Link>
                  </AlertDescription>
                </Alert>
              ) : order.status === "cancelled" ? (
                <Alert variant="destructive">
                  <AlertDescription>
                    این سفارش لغو شده است.{" "}
                    <Link to="/billing" className="underline">
                      انتخاب دوباره پلن
                    </Link>
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Card className="rounded-2xl border-primary/40">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CreditCard className="size-5 text-primary" /> واریز کارت‌به‌کارت
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3">
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-muted p-4">
                        <span
                          dir="ltr"
                          className="font-mono text-lg font-bold tracking-wider"
                          data-testid="card-number"
                        >
                          {groupCard(payment.card_number)}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            void navigator.clipboard?.writeText(payment.card_number);
                            toast.success("شماره کارت کپی شد.");
                          }}
                        >
                          <Copy className="size-4" /> کپی
                        </Button>
                      </div>
                      {(payment.card_holder || payment.bank_name) && (
                        <p className="text-sm text-muted-foreground">
                          {payment.card_holder && <>به نام {payment.card_holder}</>}{" "}
                          {payment.bank_name && <>— بانک {payment.bank_name}</>}
                        </p>
                      )}
                      <Alert>
                        <Clock className="size-4" />
                        <AlertDescription className="font-medium">
                          {payment.message}
                        </AlertDescription>
                      </Alert>
                    </CardContent>
                  </Card>

                  {order.status === "submitted" ? (
                    <Alert>
                      <Clock className="size-4" />
                      <AlertDescription>
                        اعلام پرداخت شما ({toPersianDigits(order.tracking_code ?? "")}) ثبت شد و در
                        انتظار تطبیق مدیر است. {payment.message}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Card className="rounded-2xl">
                      <CardHeader>
                        <CardTitle className="text-base">اعلام پرداخت</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <form
                          className="grid gap-4"
                          onSubmit={(e) => {
                            e.preventDefault();
                            setError(null);
                            submit.mutate();
                          }}
                        >
                          {error && (
                            <Alert variant="destructive">
                              <AlertDescription>{error}</AlertDescription>
                            </Alert>
                          )}
                          <div className="grid gap-2">
                            <Label htmlFor="tracking">شماره پیگیری / مرجع واریز</Label>
                            <Input
                              id="tracking"
                              dir="ltr"
                              value={tracking}
                              onChange={(e) => setTracking(e.target.value)}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="last4">۴ رقم آخر کارت واریزکننده</Label>
                            <Input
                              id="last4"
                              dir="ltr"
                              inputMode="numeric"
                              maxLength={4}
                              value={last4}
                              onChange={(e) => setLast4(e.target.value)}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="payer">نام صاحب کارت (اختیاری)</Label>
                            <Input
                              id="payer"
                              value={payer}
                              onChange={(e) => setPayer(e.target.value)}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="paidAt">تاریخ و ساعت واریز (اختیاری)</Label>
                            <Input
                              id="paidAt"
                              placeholder="مثلاً ۱۴۰۵/۰۷/۲۸ ساعت ۲۰:۱۵"
                              value={paidAt}
                              onChange={(e) => setPaidAt(e.target.value)}
                            />
                          </div>
                          <Button type="submit" disabled={submit.isPending}>
                            {submit.isPending && <Loader2 className="size-4 animate-spin" />}
                            پرداخت را انجام دادم
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={cancel.isPending}
                            onClick={() => cancel.mutate()}
                          >
                            لغو سفارش و ادامه با پلن فعلی
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          );
        })()
      )}
    </AppShell>
  );
}
