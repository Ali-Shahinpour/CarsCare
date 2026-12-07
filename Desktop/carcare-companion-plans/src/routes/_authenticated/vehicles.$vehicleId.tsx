import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Gauge,
  Plus,
  ShieldCheck,
  ShieldAlert,
  ClipboardCheck,
  CalendarClock,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { MaintenanceDialog } from "@/components/maintenance-dialog";
import {
  ReminderDialog,
  reminderTypeLabel,
  type ReminderQuickPresetId,
} from "@/components/reminder-dialog";
import { AttachmentThumb } from "@/components/attachment-thumb";
import { estimateUsage } from "@/lib/usage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  fetchRecords,
  fetchReminders,
  fetchVehicle,
  recordsKey,
  remindersKey,
  updateVehicle,
  vehicleLabel,
  vehiclesKey,
  type Reminder,
} from "@/lib/api";
import {
  daysUntil,
  formatCost,
  formatJalali,
  formatKm,
  formatNumber,
  relativeDayLabel,
} from "@/lib/format";

export const Route = createFileRoute("/_authenticated/vehicles/$vehicleId")({
  head: () => ({
    meta: [
      { title: "جزئیات خودرو | مراقب خودرو" },
      { name: "description", content: "تاریخچه سرویس، هزینه‌ها، مدارک و یادآورهای این خودرو." },
      { property: "og:title", content: "جزئیات خودرو در مراقب خودرو" },
      { property: "og:description", content: "مشاهده تاریخچه سرویس و یادآورهای خودرو." },
    ],
  }),
  component: VehicleDetailPage,
});

function VehicleDetailPage() {
  const { vehicleId } = Route.useParams();
  const queryClient = useQueryClient();

  const vehicleQuery = useQuery({
    queryKey: [...vehiclesKey, vehicleId],
    queryFn: () => fetchVehicle(vehicleId),
  });
  const recordsQuery = useQuery({
    queryKey: [...recordsKey, vehicleId],
    queryFn: () => fetchRecords(vehicleId),
  });
  const remindersQuery = useQuery({
    queryKey: [...remindersKey, vehicleId],
    queryFn: () => fetchReminders(vehicleId),
  });

  const [mileage, setMileage] = useState("");
  const [recordOpen, setRecordOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [reminderPreset, setReminderPreset] = useState<ReminderQuickPresetId | null>(null);
  /** اگر یادآور مدرک وجود دارد ویرایش می‌شود (برای آپلود عکس)، وگرنه با الگوی آماده ساخته می‌شود */
  const openDocReminder = (existing: Reminder | undefined, preset: ReminderQuickPresetId) => {
    setEditingReminder(existing ?? null);
    setReminderPreset(existing ? null : preset);
    setReminderOpen(true);
  };
  const openNewReminder = () => {
    setEditingReminder(null);
    setReminderPreset(null);
    setReminderOpen(true);
  };

  useEffect(() => {
    if (vehicleQuery.data) setMileage(String(vehicleQuery.data.current_mileage));
  }, [vehicleQuery.data]);

  const mileageMutation = useMutation({
    mutationFn: () => updateVehicle(vehicleId, { current_mileage: Number(mileage) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...vehiclesKey, vehicleId] });
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      toast.success("کیلومتر خودرو به‌روزرسانی شد.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const vehicle = vehicleQuery.data;
  const records = recordsQuery.data ?? [];
  const reminders = remindersQuery.data ?? [];
  const totalCost = records.reduce((sum, r) => sum + (r.cost ? Number(r.cost) : 0), 0);

  // پیدا کردن یادآورهای مربوط به بیمه و معاینه فنی
  const thirdPartyReminder = reminders.find((r) => !r.completed && r.title.includes("ثالث"));
  const bodyInsuranceReminder = reminders.find(
    (r) =>
      !r.completed &&
      (r.title.includes("بدنه") || (r.title.includes("بیمه") && !r.title.includes("ثالث"))),
  );
  const inspectionReminder = reminders.find(
    (r) => !r.completed && (r.title.includes("معاینه") || r.title.includes("فنی")),
  );

  return (
    <AppShell
      title={vehicle ? vehicleLabel(vehicle) : "جزئیات خودرو"}
      description="تاریخچه سرویس، هزینه‌ها، مدارک قانونی و یادآورهای این خودرو"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="default" onClick={openNewReminder}>
            <Plus className="size-4" /> یادآور بیمه یا سرویس
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/vehicles">
              <ArrowRight className="size-4" /> بازگشت به خودروها
            </Link>
          </Button>
        </div>
      }
    >
      {vehicleQuery.isLoading ? (
        <LoadingState label="در حال بارگذاری اطلاعات خودرو..." />
      ) : vehicleQuery.error || !vehicle ? (
        <ErrorState
          message={(vehicleQuery.error as Error | undefined)?.message ?? "خودرو یافت نشد."}
          onRetry={() => vehicleQuery.refetch()}
        />
      ) : (
        <div className="grid gap-6">
          {/* بخش وضعیت مدارک و تمدیدها: بیمه شخص ثالث، بدنه، معاینه فنی */}
          <Card className="border-primary/20 bg-muted/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <CalendarClock className="size-5 text-primary" />
                  وضعیت مدارک و سررسیدهای مهم خودرو
                </CardTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-xs text-primary hover:text-primary/80"
                  onClick={openNewReminder}
                >
                  <Plus className="size-3.5 ml-1" />
                  ثبت سررسید جدید
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {/* بیمه شخص ثالث */}
                <div className="flex flex-col justify-between rounded-lg border bg-background p-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="size-4 text-emerald-600" />
                      <span className="text-sm font-medium">بیمه شخص ثالث</span>
                    </div>
                    {thirdPartyReminder ? (
                      <Badge
                        variant="outline"
                        className="text-xs border-emerald-500/30 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20"
                      >
                        فعال
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        ثبت نشده
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {thirdPartyReminder?.target_date ? (
                      <div>
                        <p className="font-semibold text-foreground">
                          {formatJalali(thirdPartyReminder.target_date)}
                        </p>
                        <p>{relativeDayLabel(thirdPartyReminder.target_date)}</p>
                      </div>
                    ) : null}
                    {thirdPartyReminder?.attachment_path ? (
                      <div className="mt-2 flex items-center gap-2">
                        <AttachmentThumb name={thirdPartyReminder.attachment_path} />
                        <span>عکس مدرک ضمیمه شده</span>
                      </div>
                    ) : null}
                    {!thirdPartyReminder?.target_date && <span>تاریخ انقضای بیمه‌نامه ثبت نشده است.</span>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 h-8 text-xs"
                    onClick={() => openDocReminder(thirdPartyReminder, "third_party_insurance")}
                  >
                    {thirdPartyReminder ? "ویرایش / آپلود عکس مدرک" : "ثبت یادآور بیمه ثالث"}
                  </Button>
                </div>

                {/* بیمه بدنه */}
                <div className="flex flex-col justify-between rounded-lg border bg-background p-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-4 text-amber-600" />
                      <span className="text-sm font-medium">بیمه بدنه</span>
                    </div>
                    {bodyInsuranceReminder ? (
                      <Badge
                        variant="outline"
                        className="text-xs border-amber-500/30 text-amber-600 bg-amber-50 dark:bg-amber-950/20"
                      >
                        فعال
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        ثبت نشده
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {bodyInsuranceReminder?.target_date ? (
                      <div>
                        <p className="font-semibold text-foreground">
                          {formatJalali(bodyInsuranceReminder.target_date)}
                        </p>
                        <p>{relativeDayLabel(bodyInsuranceReminder.target_date)}</p>
                      </div>
                    ) : null}
                    {bodyInsuranceReminder?.attachment_path ? (
                      <div className="mt-2 flex items-center gap-2">
                        <AttachmentThumb name={bodyInsuranceReminder.attachment_path} />
                        <span>عکس مدرک ضمیمه شده</span>
                      </div>
                    ) : null}
                    {!bodyInsuranceReminder?.target_date && <span>تاریخ تمدید بیمه بدنه ثبت نشده است.</span>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 h-8 text-xs"
                    onClick={() => openDocReminder(bodyInsuranceReminder, "body_insurance")}
                  >
                    {bodyInsuranceReminder ? "ویرایش / آپلود عکس مدرک" : "ثبت یادآور بیمه بدنه"}
                  </Button>
                </div>

                {/* معاینه فنی */}
                <div className="flex flex-col justify-between rounded-lg border bg-background p-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="size-4 text-blue-600" />
                      <span className="text-sm font-medium">معاینه فنی</span>
                    </div>
                    {inspectionReminder ? (
                      <Badge
                        variant="outline"
                        className="text-xs border-blue-500/30 text-blue-600 bg-blue-50 dark:bg-blue-950/20"
                      >
                        معتبر
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        ثبت نشده
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {inspectionReminder?.target_date ? (
                      <div>
                        <p className="font-semibold text-foreground">
                          {formatJalali(inspectionReminder.target_date)}
                        </p>
                        <p>{relativeDayLabel(inspectionReminder.target_date)}</p>
                      </div>
                    ) : null}
                    {inspectionReminder?.attachment_path ? (
                      <div className="mt-2 flex items-center gap-2">
                        <AttachmentThumb name={inspectionReminder.attachment_path} />
                        <span>عکس مدرک ضمیمه شده</span>
                      </div>
                    ) : null}
                    {!inspectionReminder?.target_date && <span>تاریخ اعتبار معاینه فنی وارد نشده است.</span>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 h-8 text-xs"
                    onClick={() => openDocReminder(inspectionReminder, "inspection")}
                  >
                    {inspectionReminder ? "ویرایش / آپلود عکس مدرک" : "ثبت یادآور معاینه فنی"}
                  </Button>
                  {(() => {
                    const d = daysUntil(inspectionReminder?.target_date);
                    return d !== null && d <= 45 ? (
                      <Button asChild size="sm" className="mt-2 h-8 bg-sky-600 text-xs text-white hover:bg-sky-700">
                        <Link to="/inspection-centers">
                          <MapPin className="size-3.5" /> مراکز معاینه فنی نزدیک من
                        </Link>
                      </Button>
                    ) : null;
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* کارت‌های مشخصات، کیلومتر و آمار کلی */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">مشخصات خودرو</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-1.5 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>برند و مدل:</span>
                  <span className="font-medium text-foreground">
                    {vehicle.brand} {vehicle.model}
                  </span>
                </div>
                {vehicle.year && (
                  <div className="flex justify-between">
                    <span>سال ساخت:</span>
                    <span className="font-medium text-foreground">
                      {formatNumber(vehicle.year)}
                    </span>
                  </div>
                )}
                {vehicle.plate_number && (
                  <div className="flex justify-between">
                    <span>شماره پلاک:</span>
                    <span className="font-medium text-foreground">{vehicle.plate_number}</span>
                  </div>
                )}
                {vehicle.purchase_date && (
                  <div className="flex justify-between">
                    <span>تاریخ خرید:</span>
                    <span className="font-medium text-foreground">
                      {formatJalali(vehicle.purchase_date)}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Gauge className="size-4" /> کیلومتر فعلی
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                <p className="text-lg font-bold">{formatKm(vehicle.current_mileage)}</p>
                {(() => {
                  const usage = estimateUsage(vehicle, records);
                  if (!usage.kmPerDay)
                    return (
                      <p className="rounded-lg bg-muted/50 p-2 text-[11px] leading-5 text-muted-foreground">
                        با ثبت دو سرویس دارای کیلومتر، میزان مصرف روزانه تخمین زده می‌شود و نزدیک
                        موعد هر سرویس پیامک دریافت می‌کنید.
                      </p>
                    );
                  return (
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-2 text-xs leading-6">
                      <p>
                        میانگین کارکرد:{" "}
                        <strong className="text-primary">
                          {formatNumber(Math.round(usage.kmPerDay))} کیلومتر در روز
                        </strong>
                      </p>
                      <p className="text-muted-foreground">
                        کیلومتر تخمینی امروز: {formatKm(usage.estimatedMileage)}
                      </p>
                    </div>
                  );
                })()}
                <Label htmlFor="update-mileage" className="text-xs text-muted-foreground">
                  به‌روزرسانی کیلومتر
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="update-mileage"
                    inputMode="numeric"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                  />
                  <Button
                    onClick={() => {
                      const km = Number(mileage);
                      if (!Number.isFinite(km) || km < 0) {
                        toast.error("کیلومتر باید عددی مثبت باشد.");
                        return;
                      }
                      mileageMutation.mutate();
                    }}
                    disabled={mileageMutation.isPending}
                  >
                    ذخیره
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">آمار سرویس و یادآور</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-1.5 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>تعداد سرویس‌ها:</span>
                  <span className="font-medium text-foreground">
                    {formatNumber(records.length)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>مجموع هزینه‌ها:</span>
                  <span className="font-medium text-foreground">{formatCost(totalCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>یادآورهای فعال:</span>
                  <span className="font-medium text-foreground">
                    {formatNumber(reminders.filter((r) => !r.completed).length)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* لیست تاریخچه سرویس‌ها */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">تاریخچه سرویس‌ها</CardTitle>
              <Button size="sm" onClick={() => setRecordOpen(true)}>
                <Plus className="size-4" /> ثبت سرویس جدید
              </Button>
            </CardHeader>
            <CardContent>
              {recordsQuery.isLoading ? (
                <LoadingState label="در حال بارگذاری سرویس‌ها..." />
              ) : records.length === 0 ? (
                <EmptyState
                  title="سرویسی ثبت نشده است"
                  description="اولین سرویس یا تعویض قطعه این خودرو را ثبت کنید."
                />
              ) : (
                <ul className="divide-y">
                  {records.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">{r.title}</p>
                        <p className="text-muted-foreground">
                          {r.service_type}
                          {r.mileage != null && ` · ${formatKm(r.mileage)}`}
                        </p>
                      </div>
                      <div className="text-muted-foreground text-left">
                        <p>{formatJalali(r.service_date)}</p>
                        <p className="font-semibold text-foreground">{formatCost(r.cost)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* لیست یادآورها */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">همه یادآورها</CardTitle>
              <Button size="sm" variant="outline" onClick={openNewReminder}>
                <Plus className="size-4" /> یادآور جدید
              </Button>
            </CardHeader>
            <CardContent>
              {remindersQuery.isLoading ? (
                <LoadingState label="در حال دریافت یادآورها..." />
              ) : reminders.length === 0 ? (
                <EmptyState
                  title="یادآوری ثبت نشده است"
                  description="برای این خودرو یادآور بیمه، معاینه یا تعویض قطعات بسازید."
                />
              ) : (
                <ul className="divide-y">
                  {reminders.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">{r.title}</p>
                        <p className="text-muted-foreground">
                          {reminderTypeLabel(r.reminder_type)}
                        </p>
                      </div>
                      <div className="text-muted-foreground text-left">
                        {r.target_date && (
                          <p>
                            {formatJalali(r.target_date)} — {relativeDayLabel(r.target_date)}
                          </p>
                        )}
                        {r.target_mileage != null && (
                          <p>کیلومتر هدف: {formatKm(r.target_mileage)}</p>
                        )}
                      </div>
                      <Badge variant={r.completed ? "secondary" : "default"}>
                        {r.completed ? "انجام شده" : "فعال"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <MaintenanceDialog
        open={recordOpen}
        onOpenChange={setRecordOpen}
        record={null}
        vehicles={vehicle ? [vehicle] : []}
        defaultVehicleId={vehicleId}
      />
      <ReminderDialog
        open={reminderOpen}
        onOpenChange={setReminderOpen}
        reminder={editingReminder}
        preset={reminderPreset}
        vehicles={vehicle ? [vehicle] : []}
        defaultVehicleId={vehicleId}
      />
    </AppShell>
  );
}
