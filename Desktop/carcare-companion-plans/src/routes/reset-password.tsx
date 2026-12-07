import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { resetPassword } from "@/lib/api";
import { notifyAuthChanged } from "@/hooks/use-auth";
import { persianAuthError } from "@/lib/auth-errors";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "تعیین رمز عبور جدید | مراقب خودرو" },
      { name: "description", content: "رمز عبور جدید حساب مراقب خودرو خود را تعیین کنید." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});
function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") || "";
    setToken(value);
    if (value.length < 40)
      setError("این لینک معتبر نیست. لطفاً از صفحه بازیابی رمز عبور، لینک جدید درخواست کنید.");
    setChecking(false);
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
    if (password !== confirm) return setError("رمز عبور و تکرار آن یکسان نیستند.");
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      notifyAuthChanged();
      toast.success("رمز عبور با موفقیت تغییر کرد.");
      navigate({ to: "/dashboard", replace: true });
    } catch (error) {
      setError(persianAuthError((error as Error).message));
    } finally {
      setSubmitting(false);
    }
  }
  if (checking)
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  return (
    <AuthCard
      title="تعیین رمز عبور جدید"
      description="رمز عبور جدید خود را وارد کنید."
      footer={
        <Link to="/forgot-password" className="font-medium text-primary hover:underline">
          درخواست لینک جدید
        </Link>
      }
    >
      <form className="grid gap-4" onSubmit={submit}>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-2">
          <Label htmlFor="password">رمز عبور جدید</Label>
          <Input
            id="password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={!token}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="confirm">تکرار رمز عبور جدید</Label>
          <Input
            id="confirm"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            disabled={!token}
          />
        </div>
        <Button type="submit" disabled={submitting || !token} className="w-full">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? "در حال ذخیره…" : "ذخیره رمز عبور"}
        </Button>
      </form>
    </AuthCard>
  );
}
