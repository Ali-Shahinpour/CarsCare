import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, ExternalLink, MapPin, Navigation, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fetchInspectionCenters, inspectionCentersKey } from "@/lib/api";
import { toPersianDigits } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/inspection-centers")({
  head: () => ({
    meta: [
      { title: "مراکز معاینه فنی نزدیک من | مراقب خودرو" },
      { name: "description", content: "نزدیک‌ترین مراکز معاینه فنی خودرو با لینک مسیریابی نشان." },
    ],
  }),
  component: InspectionCentersPage,
});

function InspectionCentersPage() {
  const q = useQuery({ queryKey: inspectionCentersKey, queryFn: fetchInspectionCenters, staleTime: 10 * 60_000 });
  const data = q.data;

  return (
    <AppShell
      title="مراکز معاینه فنی نزدیک من"
      description={
        data?.city
          ? `بر اساس محل سکونت شما: ${data.city}${data.area ? `، ${data.area}` : ""}`
          : "نزدیک‌ترین مراکز معاینه فنی با مسیریابی نشان"
      }
      actions={
        data?.search_url ? (
          <Button asChild variant="outline">
            <a href={data.search_url} target="_blank" rel="noreferrer">
              <Search className="size-4" /> جستجو در نقشه نشان
            </a>
          </Button>
        ) : undefined
      }
    >
      {q.isLoading ? (
        <LoadingState label="در حال پیدا کردن مراکز معاینه فنی اطراف شما..." />
      ) : q.error ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !data?.has_location ? (
        <EmptyState
          title="محل سکونت شما ثبت نشده است"
          description="برای پیدا کردن نزدیک‌ترین مراکز معاینه فنی، شهر و محله خود را در پروفایل ثبت کنید."
          action={
            <Button asChild>
              <Link to="/profile">
                <MapPin className="size-4" /> ثبت محل سکونت
              </Link>
            </Button>
          }
        />
      ) : data.items.length === 0 ? (
        <Card className="overflow-hidden">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500">
              <ClipboardCheck className="size-7" />
            </span>
            <p className="max-w-md text-sm leading-7 text-muted-foreground">
              نزدیک‌ترین مراکز معاینه فنی اطراف محل سکونت شما را مستقیم در نقشه نشان ببینید و با یک لمس
              مسیریابی کنید.
            </p>
            {data.search_url && (
              <Button asChild size="lg">
                <a href={data.search_url} target="_blank" rel="noreferrer">
                  <Navigation className="size-4" /> نمایش مراکز معاینه فنی در نشان
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.items.map((c, i) => (
            <Card key={`${c.title}-${i}`} className="transition hover:-translate-y-0.5 hover:shadow-lg">
              <CardContent className="flex items-start gap-3 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 font-bold text-sky-600">
                  {toPersianDigits(i + 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.title}</p>
                  {c.address && <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.address}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    فاصله تقریبی: {toPersianDigits(c.distance_km.toLocaleString("en-US"))} کیلومتر
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <a href={c.route_url} target="_blank" rel="noreferrer">
                        <Navigation className="size-4" /> مسیریابی با نشان
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <a href={c.map_url} target="_blank" rel="noreferrer">
                        <ExternalLink className="size-4" /> روی نقشه
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
