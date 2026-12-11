import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { fetchPlans, plansKey, register, type LocationInput } from "@/lib/api";
import { LocationFields, LocationNotice } from "@/components/location-fields";
import { useQuery } from "@tanstack/react-query";
import { formatNumber } from "@/lib/format";
import { MONTH_LABELS, parseIntent, savePlanIntent } from "@/lib/plan-intent";
import { notifyAuthChanged } from "@/hooks/use-auth";
import { persianAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "ثبت‌نام در مراقب خودرو | مدیریت نگهداری خودرو" },
      {
        name: "description",
        content:
          "حساب مراقب خودرو بسازید و سرویس‌ها، هزینه‌ها و یادآورهای نگهداری خودرو خود را ثبت کنید.",
      },
      { property: "og:title", content: "ثبت‌نام در مراقب خودرو" },
      {
        property: "og:description",
        content: "ساخت حساب کاربری برای مدیریت سرویس و نگهداری خودرو.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { plan?: string; months?: number } => {
    const intent = parseIntent(search["plan"], search["months"]);
    return intent ? { plan: intent.plan_id, months: intent.months } : {};
  },
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const intent = parseIntent(search.plan, search.months);
  const plansQuery = useQuery({
    queryKey: plansKey,
    queryFn: fetchPlans,
    enabled: intent !== null,
  });
  const chosenPlan = plansQuery.data?.plans.find((p) => p.id === intent?.plan_id);
  const { session, loading: sessionLoading } = useAuth();

  // Keep the choice even if the visitor switches to the login page.
  useEffect(() => {
    if (intent) savePlanIntent(intent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.plan, search.months]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSeller, setIsSeller] = useState(false);
  const [location, setLocation] = useState<LocationInput>({ city: null, area: "", lat: null, lng: null });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/dashboard", replace: true });
  }, [session, navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) return setError("نام و نام خانوادگی را وارد کنید.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("قالب ایمیل وارد شده صحیح نیست.");
    if (phone.trim() && !/^0?\d{10,11}$/.test(phone.trim().replace(/\s/g, "")))
      return setError("شماره موبایل معتبر نیست (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
    if (password.length < 6) return setError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
    if (password !== confirm) return setError("رمز عبور و تکرار آن یکسان نیستند.");
    if (!location.city)
      return setError("شهر محل سکونت را انتخاب کنید؛ برای اعلان‌های هواشناسی و مراکز معاینه فنی لازم است.");

    setSubmitting(true);
    try {
      const data = await register({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        city: location.city,
        area: location.area?.trim() || null,
        lat: location.lat ?? null,
        lng: location.lng ?? null,
        ...(intent ? { plan_id: intent.plan_id, months: intent.months } : {}),
      });
      setSubmitting(false);
      if (data.requires_verification) {
        setNeedsVerification(true);
        return;
      }
      savePlanIntent(null);
      notifyAuthChanged();
      if (data.order_id)
        navigate({ to: "/checkout", search: { order: data.order_id }, replace: true });
      else navigate({ to: isSeller ? "/seller" : "/dashboard", replace: true });
    } catch (error) {
      setSubmitting(false);
      setError(persianAuthError((error as Error).message));
    }
  }

  if (sessionLoading || session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (needsVerification) {
    return (
      <AuthCard title="ایمیل خود را تأیید کنید" description="یک لینک تأیید برای شما ارسال شد.">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MailCheck className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            به نشانی{" "}
            <span dir="ltr" className="font-medium text-foreground">
              {email}
            </span>{" "}
            یک ایمیل تأیید فرستادیم. پس از کلیک روی لینک، می‌توانید وارد حساب خود شوید.
          </p>
          <Button asChild className="w-full">
            <Link to="/login">رفتن به صفحه ورود</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="ساخت حساب کاربری"
      description="اطلاعات خود را وارد کنید تا مدیریت خودروها را شروع کنید."
      footer={
        <>
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            وارد شوید
          </Link>
        </>
      }
    >
      <div className="mb-4 rounded-xl border bg-muted/50 p-3 text-sm">
        {intent ? (
          <>
            پلن انتخابی: <strong>{chosenPlan?.name ?? intent.plan_id}</strong> —{" "}
            {MONTH_LABELS[intent.months]}
            {chosenPlan && (
              <> — مبلغ {formatNumber(chosenPlan.prices[String(intent.months)] ?? 0)} تومان</>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              بعد از ثبت‌نام به صفحه پرداخت هدایت می‌شوید.
            </p>
          </>
        ) : (
          <>
            پلن رایگان: ۱ خودرو، حداکثر ۲ سرویس، بدون یادآور.{" "}
            <Link to="/" hash="plans" className="text-primary hover:underline">
              مشاهده پلن‌های پولی
            </Link>
          </>
        )}
      </div>
      <form className="grid gap-4" onSubmit={handleSubmit}>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-2">
          <Label htmlFor="full-name">نام و نام خانوادگی</Label>
          <Input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="phone">شماره موبایل (اختیاری)</Label>
          <Input
            id="phone"
            dir="ltr"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09123456789"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="email">ایمیل</Label>
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">رمز عبور</Label>
          <Input
            id="password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">حداقل ۶ کاراکتر.</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="confirm">تکرار رمز عبور</Label>
          <Input
            id="confirm"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        <div className="grid gap-3 rounded-2xl border bg-muted/30 p-3">
          <LocationNotice />
          <LocationFields value={location} onChange={setLocation} required />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-muted/30 p-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-[var(--primary)]"
            checked={isSeller}
            onChange={(e) => setIsSeller(e.target.checked)}
          />
          <span>
            <strong>فروشنده هستم</strong>
            <span className="block text-xs text-muted-foreground">
              فروشگاه یا محصولاتتان را در فروشگاه مراقب خودرو نمایش دهید.
            </span>
          </span>
        </label>

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? "در حال ثبت‌نام…" : "ثبت‌نام"}
        </Button>
      </form>
    </AuthCard>
  );
}
