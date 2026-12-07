import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PlanPicker } from "@/components/plan-picker";
import { savePlanIntent } from "@/lib/plan-intent";
import { Car, Wrench, BellRing, Gauge, Receipt, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "مراقب خودرو | مدیریت سرویس و نگهداری خودرو" },
      {
        name: "description",
        content:
          "با مراقب خودرو تاریخچه سرویس خودرو، کیلومتر باقی‌مانده تا سرویس بعدی، یادآورهای دوره‌ای و هزینه‌های تعمیرات را یک‌جا مدیریت کنید.",
      },
      { property: "og:title", content: "مراقب خودرو | مدیریت سرویس و نگهداری خودرو" },
      {
        property: "og:description",
        content:
          "ثبت سرویس‌ها، یادآور دوره‌ای و کنترل هزینه‌های نگهداری خودرو در یک اپلیکیشن فارسی.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Car,
    title: "پروفایل خودروها",
    text: "برند، مدل، سال ساخت، پلاک و کیلومتر فعلی هر خودرو را ثبت و به‌روز کنید.",
  },
  {
    icon: Wrench,
    title: "تاریخچه سرویس",
    text: "همه سرویس‌ها از تعویض روغن تا تسمه تایم با تاریخ، کیلومتر و توضیحات ثبت می‌شود.",
  },
  {
    icon: BellRing,
    title: "یادآور هوشمند",
    text: "یادآور بر اساس تاریخ یا کیلومتر بسازید تا هیچ سرویسی از قلم نیفتد.",
  },
  {
    icon: Gauge,
    title: "کیلومتر باقی‌مانده",
    text: "همیشه بدانید تا سرویس بعدی چند کیلومتر یا چند روز باقی مانده است.",
  },
  {
    icon: Receipt,
    title: "هزینه‌های نگهداری",
    text: "مجموع هزینه‌ها را به تومان ببینید و روند خرج خودرو را زیر نظر بگیرید.",
  },
  {
    icon: ShieldCheck,
    title: "اطلاعات خصوصی",
    text: "داده‌های هر کاربر جدا و محافظت‌شده است؛ فقط شما به خودروهایتان دسترسی دارید.",
  },
] as const;

function Landing() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const goFree = () => {
    savePlanIntent(null);
    navigate({ to: session ? "/dashboard" : "/register" });
  };
  const goPaid = (plan: string, months: number) => {
    if (session) {
      savePlanIntent({ plan_id: plan, months });
      navigate({ to: "/dashboard" });
    } else navigate({ to: "/register", search: { plan, months } });
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-primary">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Car className="size-5" />
            </span>
            <span className="text-base">مراقب خودرو</span>
          </Link>
          <div className="ms-auto flex items-center gap-2">
            {loading ? null : session ? (
              <Button asChild size="sm">
                <Link to="/dashboard">داشبورد</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">ورود</Link>
                </Button>
                <Button size="sm" onClick={goFree}>
                  پلن رایگان
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-primary">
              <Wrench className="size-3.5" />
              همیار نگهداری خودرو
            </span>
            <h1 className="mt-5 text-3xl font-bold leading-tight text-foreground md:text-4xl">
              سرویس‌های خودرو را به‌موقع و بدون فراموشی انجام دهید
            </h1>
            <p className="mt-4 text-sm leading-7 text-muted-foreground md:text-base">
              مراقب خودرو تاریخچه سرویس، کیلومتر باقی‌مانده تا سرویس بعدی، یادآورهای دوره‌ای و
              هزینه‌های تعمیرات خودروهای شما را در یک داشبورد ساده و فارسی جمع می‌کند.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {session ? (
                <Button asChild size="lg">
                  <Link to="/dashboard">ورود به داشبورد</Link>
                </Button>
              ) : (
                <Button size="lg" onClick={goFree}>
                  پلن رایگان
                </Button>
              )}
              <Button asChild size="lg" variant="secondary">
                <a href="#plans">مشاهده پلن‌ها</a>
              </Button>
              {!session && (
                <Button asChild size="lg" variant="outline">
                  <Link to="/login">قبلاً حساب دارم</Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="mb-6 text-center text-xl font-bold text-foreground">
            هر چیزی که برای نگهداری خودرو لازم دارید
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Card key={feature.title}>
                <CardHeader className="pb-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <feature.icon className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-base">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-muted-foreground">{feature.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="plans" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16">
          <h2 className="mb-2 text-center text-xl font-bold text-foreground">پلن‌ها و قیمت‌ها</h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            با پلن رایگان شروع کنید یا پلن پولی و مدت آن (۱، ۳، ۶ یا ۱۲ ماه) را انتخاب کنید.
          </p>
          <PlanPicker
            onFree={goFree}
            onPaid={goPaid}
            freeLabel="پلن رایگان"
            paidLabel="انتخاب و ثبت‌نام"
          />
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="rounded-2xl border bg-background p-8 text-center">
            <h2 className="text-xl font-bold text-foreground">
              همین امروز خودرویتان را اضافه کنید
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
              در چند دقیقه اطلاعات خودرو و سرویس‌های گذشته را ثبت کنید و اولین یادآور خود را بسازید.
            </p>
            {session ? (
              <Button asChild size="lg" className="mt-6">
                <Link to="/dashboard">ورود به داشبورد</Link>
              </Button>
            ) : (
              <Button size="lg" className="mt-6" onClick={goFree}>
                پلن رایگان
              </Button>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t bg-background py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground">
          مراقب خودرو — مدیریت سرویس و نگهداری خودرو
        </div>
      </footer>
    </div>
  );
}
