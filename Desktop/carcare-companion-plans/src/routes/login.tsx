import { toast } from "sonner";
import { takeAfterLogin } from "@/lib/after-login";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { login, otpAvailable, requestOtp, verifyOtp } from "@/lib/api";
import { notifyAuthChanged } from "@/hooks/use-auth";
import { persianAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "ورود به مراقب خودرو | مدیریت سرویس خودرو" },
      {
        name: "description",
        content:
          "با ایمیل و رمز عبور خود به حساب مراقب خودرو وارد شوید و سرویس‌های خودرو را مدیریت کنید.",
      },
      { property: "og:title", content: "ورود به مراقب خودرو" },
      {
        property: "og:description",
        content: "ورود به حساب کاربری مراقب خودرو برای مدیریت نگهداری خودرو.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { session, loading: sessionLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"email" | "otp">("email");
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  useEffect(() => {
    void otpAvailable().then(setOtpEnabled);
  }, []);

  async function handleOtp(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (!codeSent) {
        await requestOtp(phone.trim());
        setCodeSent(true);
        toast.success("اگر این شماره در مراقب خودرو ثبت شده باشد، کد ورود پیامک می‌شود.");
      } else {
        await verifyOtp(phone.trim(), code.trim());
        notifyAuthChanged();
        navigate({ to: takeAfterLogin() as "/dashboard", replace: true });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (session) navigate({ to: takeAfterLogin() as "/dashboard", replace: true });
  }, [session, navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("ایمیل و رمز عبور را وارد کنید.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      notifyAuthChanged();
    } catch (error) {
      setSubmitting(false);
      setError(persianAuthError((error as Error).message));
      return;
    }
    setSubmitting(false);
    navigate({ to: takeAfterLogin() as "/dashboard", replace: true });
  }

  if (sessionLoading || session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthCard
      title="ورود به حساب"
      description="برای مشاهده داشبورد خودروهایتان وارد شوید."
      footer={
        <>
          حساب کاربری ندارید؟{" "}
          <Link to="/register" className="font-medium text-primary hover:underline">
            ثبت‌نام کنید
          </Link>
        </>
      }
    >
      {otpEnabled && (
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-sm">
          <button
            type="button"
            onClick={() => {
              setMode("email");
              setError(null);
            }}
            className={
              mode === "email"
                ? "rounded-md bg-background py-2 font-medium shadow-sm"
                : "py-2 text-muted-foreground"
            }
          >
            ایمیل و رمز
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("otp");
              setError(null);
            }}
            className={
              mode === "otp"
                ? "rounded-md bg-background py-2 font-medium shadow-sm"
                : "py-2 text-muted-foreground"
            }
          >
            کد پیامکی
          </button>
        </div>
      )}
      {mode === "otp" && otpEnabled ? (
        <form className="grid gap-4" onSubmit={handleOtp}>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="otp-phone">شماره موبایل</Label>
            <Input
              id="otp-phone"
              dir="ltr"
              inputMode="tel"
              value={phone}
              disabled={codeSent}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09123456789"
            />
          </div>
          {codeSent && (
            <div className="grid gap-2">
              <Label htmlFor="otp-code">کد ۶ رقمی</Label>
              <Input
                id="otp-code"
                dir="ltr"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button
                type="button"
                className="text-start text-xs text-primary"
                onClick={() => {
                  setCodeSent(false);
                  setCode("");
                }}
              >
                تغییر شماره / ارسال دوباره
              </button>
            </div>
          )}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {codeSent ? "ورود" : "ارسال کد"}
          </Button>
        </form>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit}>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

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
            <div className="flex items-center justify-between">
              <Label htmlFor="password">رمز عبور</Label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                رمز عبور را فراموش کرده‌اید؟
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "در حال ورود…" : "ورود"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
