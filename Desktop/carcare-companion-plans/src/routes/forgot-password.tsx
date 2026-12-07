import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requestPasswordReset } from "@/lib/api";
import { persianAuthError } from "@/lib/auth-errors";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "بازیابی رمز عبور | مراقب خودرو" },
      {
        name: "description",
        content: "لینک بازیابی رمز عبور حساب مراقب خودرو را روی ایمیل خود دریافت کنید.",
      },
      { property: "og:title", content: "بازیابی رمز عبور مراقب خودرو" },
      { property: "og:description", content: "دریافت لینک بازنشانی رمز عبور از طریق ایمیل." },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("قالب ایمیل وارد شده صحیح نیست.");
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (error) {
      setError(persianAuthError((error as Error).message));
    }
    setSubmitting(false);
  }

  if (sent) {
    return (
      <AuthCard title="ایمیل ارسال شد" description="لینک بازنشانی رمز عبور برای شما فرستاده شد.">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MailCheck className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            اگر حسابی با نشانی{" "}
            <span dir="ltr" className="font-medium text-foreground">
              {email}
            </span>{" "}
            وجود داشته باشد، لینک بازنشانی رمز عبور برای آن ارسال شده است.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">بازگشت به ورود</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="بازیابی رمز عبور"
      description="ایمیل حساب خود را وارد کنید تا لینک بازنشانی ارسال شود."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          بازگشت به صفحه ورود
        </Link>
      }
    >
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? "در حال ارسال…" : "ارسال لینک بازیابی"}
        </Button>
      </form>
    </AuthCard>
  );
}
