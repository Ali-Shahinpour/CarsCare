import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  ClipboardCheck,
  Wrench,
  Sparkles,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { UpgradeCard } from "@/components/upgrade-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import {
  ReminderDialog,
  reminderTypeLabel,
  type ReminderQuickPresetId,
} from "@/components/reminder-dialog";
import { AttachmentThumb } from "@/components/attachment-thumb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  deleteReminder,
  fetchReminders,
  fetchVehicles,
  remindersKey,
  updateReminder,
  vehicleLabel,
  vehiclesKey,
  type Reminder,
  type Vehicle,
  billingKey,
  fetchBillingStatus,
} from "@/lib/api";
import { daysUntil, formatJalali, formatKm, formatNumber, relativeDayLabel } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/reminders")({
  head: () => ({
    meta: [
      { title: "یادآورهای سرویس و بیمه | مراقب خودرو" },
      {
        name: "description",
        content:
          "یادآورهای بیمه، معاینه فنی و سرویس بر پایه تاریخ و کیلومتر: پیش‌رو، عقب‌افتاده و انجام‌شده.",
      },
      { property: "og:title", content: "یادآورهای سرویس و بیمه در مراقب خودرو" },
      {
        property: "og:description",
        content: "مدیریت یادآورهای دوره‌ای نگهداری، بیمه و مدارک خودرو.",
      },
    ],
  }),
  component: RemindersPage,
});

export function isReminderOverdue(reminder: Reminder, vehicle: Vehicle | undefined): boolean {
  const dateOverdue = reminder.target_date ? (daysUntil(reminder.target_date) ?? 0) < 0 : false;
  const mileageOverdue =
    reminder.target_mileage != null && vehicle
      ? vehicle.current_mileage >= reminder.target_mileage
      : false;
  return dateOverdue || mileageOverdue;
}

function getReminderCategory(title: string): {
  icon: typeof ShieldCheck;
  label: string;
  badgeClass: string;
} {
  if (title.includes("ثالث")) {
    return {
      icon: ShieldCheck,
      label: "بیمه شخص ثالث",
      badgeClass: "border-emerald-500/30 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20",
    };
  }
  if (title.includes("بدنه") || title.includes("بیمه")) {
    return {
      icon: ShieldAlert,
      label: "بیمه",
      badgeClass: "border-amber-500/30 text-amber-600 bg-amber-50 dark:bg-amber-950/20",
    };
  }
  if (title.includes("معاینه") || title.includes("فنی")) {
    return {
      icon: ClipboardCheck,
      label: "معاینه فنی",
      badgeClass: "border-blue-500/30 text-blue-600 bg-blue-50 dark:bg-blue-950/20",
    };
  }
  return {
    icon: Wrench,
    label: "سرویس دوره‌ای",
    badgeClass: "border-slate-500/30 text-slate-600 bg-slate-50 dark:bg-slate-900/20",
  };
}

function RemindersPage() {
  const billing = useQuery({ queryKey: billingKey, queryFn: fetchBillingStatus });

  if (billing.isLoading)
    return (
      <AppShell title="یادآورها">
        <LoadingState label="در حال بررسی وضعیت اشتراک..." />
      </AppShell>
    );

  if (billing.data && !billing.data.plan.reminders)
    return (
      <AppShell
        title="یادآورها"
        description="یادآور بیمه، معاینه فنی و سرویس بر اساس تاریخ و کیلومتر"
      >
        <UpgradeCard
          title="یادآورها در پلن شما فعال نیست"
          description="در پلن رایگان امکان ساخت یادآور وجود ندارد. با ارتقا به پلن حرفه‌ای یا نامحدود، یادآور تاریخی، کیلومتری و پیامکی فعال می‌شود."
        />
      </AppShell>
    );

  return <RemindersContent />;
}

function RemindersContent() {
  const queryClient = useQueryClient();
  const vehiclesQuery = useQuery({ queryKey: vehiclesKey, queryFn: () => fetchVehicles() });
  const remindersQuery = useQuery({ queryKey: remindersKey, queryFn: () => fetchReminders() });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [preset, setPreset] = useState<ReminderQuickPresetId | null>(null);
  const openNew = (p: ReminderQuickPresetId | null = null) => {
    setEditing(null);
    setPreset(p);
    setDialogOpen(true);
  };

  const toggleMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      updateReminder(id, { completed }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: remindersKey });
      toast.success(
        variables.completed ? "یادآور انجام‌شده علامت خورد." : "یادآور به حالت فعال بازگشت.",
      );
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteReminder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: remindersKey });
      toast.success("یادآور حذف شد.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const vehicles = vehiclesQuery.data ?? [];
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const all = remindersQuery.data ?? [];
  const active = all.filter((r) => !r.completed);
  const overdue = active.filter((r) => isReminderOverdue(r, vehicleById.get(r.vehicle_id)));
  const upcoming = active.filter((r) => !isReminderOverdue(r, vehicleById.get(r.vehicle_id)));
  const completed = all.filter((r) => r.completed);

  function renderList(items: Reminder[], emptyTitle: string) {
    if (items.length === 0) return <EmptyState title={emptyTitle} />;
    return (
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {items.map((r) => {
              const vehicle = vehicleById.get(r.vehicle_id);
              const remainingKm =
                r.target_mileage != null && vehicle
                  ? r.target_mileage - vehicle.current_mileage
                  : null;
              const category = getReminderCategory(r.title);
              const CategoryIcon = category.icon;

              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
                    <CategoryIcon className="size-4 text-primary" />
                  </div>
                  <div className="min-w-44 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{r.title}</p>
                      <Badge
                        variant="outline"
                        className={`text-[11px] px-1.5 py-0 ${category.badgeClass}`}
                      >
                        {category.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {vehicleLabel(vehicle)} · {reminderTypeLabel(r.reminder_type)}
                    </p>
                    {r.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
                    )}
                  </div>
                  <div className="text-muted-foreground text-left text-xs">
                    {r.target_date && (
                      <p>
                        {formatJalali(r.target_date)} — {relativeDayLabel(r.target_date)}
                      </p>
                    )}
                    {r.target_mileage != null && (
                      <p>کیلومتر سررسید: {formatKm(r.target_mileage)}</p>
                    )}
                    {remainingKm !== null && !r.completed && (
                      <p className={remainingKm < 0 ? "font-semibold text-destructive" : ""}>
                        {remainingKm >= 0
                          ? `${formatKm(remainingKm)} مانده`
                          : `${formatKm(Math.abs(remainingKm))} گذشته`}
                      </p>
                    )}
                  </div>
                  {category.label === "معاینه فنی" && !r.completed && (daysUntil(r.target_date) ?? 999) <= 45 && (
                    <Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
                      <Link to="/inspection-centers">
                        <MapPin className="size-3.5 text-sky-600" /> مراکز نزدیک
                      </Link>
                    </Button>
                  )}
                  <AttachmentThumb name={r.attachment_path} />
                  <Badge variant={r.completed ? "secondary" : "default"}>
                    {r.completed ? "انجام شده" : "فعال"}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0"
                      onClick={() => toggleMutation.mutate({ id: r.id, completed: !r.completed })}
                      disabled={toggleMutation.isPending}
                      title={r.completed ? "بازگرداندن به فعال" : "علامت‌گذاری به‌عنوان انجام‌شده"}
                    >
                      {r.completed ? (
                        <RotateCcw className="size-4" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0"
                      onClick={() => {
                        setEditing(r);
                        setPreset(null);
                        setDialogOpen(true);
                      }}
                      title="ویرایش"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0 text-destructive hover:bg-destructive/10"
                      onClick={() => removeMutation.mutate(r.id)}
                      disabled={removeMutation.isPending}
                      title="حذف"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    );
  }

  return (
    <AppShell
      title="یادآورهای سرویس، بیمه و مدارک"
      description="مدیریت سررسید تمدید بیمه، معاینه فنی و سرویس‌های دوره‌ای بر پایه تاریخ یا کیلومتر"
      actions={
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
          disabled={vehicles.length === 0}
        >
          <Plus className="size-4" /> ثبت یادآور جدید
        </Button>
      }
    >
      {vehiclesQuery.isLoading || remindersQuery.isLoading ? (
        <LoadingState label="در حال دریافت یادآورها و خودروها..." />
      ) : remindersQuery.error || vehiclesQuery.error ? (
        <ErrorState
          message={((remindersQuery.error ?? vehiclesQuery.error) as Error).message}
          onRetry={() => {
            remindersQuery.refetch();
            vehiclesQuery.refetch();
          }}
        />
      ) : vehicles.length === 0 ? (
        <EmptyState
          title="ابتدا خودرو اضافه کنید"
          description="برای ثبت سررسید بیمه، معاینه فنی یا سرویس باید حداقل یک خودرو داشته باشید."
          action={
            <Button asChild>
              <Link to="/vehicles">افزودن خودرو</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {/* نوار اکشن سریع برای بیمه و معاینه فنی */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-4 text-primary" />
              <span>اقدام سریع برای تمدید مدارک قانونی:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs bg-background hover:border-emerald-500 hover:text-emerald-600"
                onClick={() => openNew("third_party_insurance")}
              >
                <ShieldCheck className="size-3.5 text-emerald-600" />
                ثبت بیمه ثالث
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs bg-background hover:border-amber-500 hover:text-amber-600"
                onClick={() => openNew("body_insurance")}
              >
                <ShieldAlert className="size-3.5 text-amber-600" />
                ثبت بیمه بدنه
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs bg-background hover:border-blue-500 hover:text-blue-600"
                onClick={() => openNew("inspection")}
              >
                <ClipboardCheck className="size-3.5 text-blue-600" />
                ثبت معاینه فنی
              </Button>
            </div>
          </div>

          <Tabs defaultValue="upcoming">
            <TabsList>
              <TabsTrigger value="upcoming">پیش‌رو ({formatNumber(upcoming.length)})</TabsTrigger>
              <TabsTrigger value="overdue">عقب‌افتاده ({formatNumber(overdue.length)})</TabsTrigger>
              <TabsTrigger value="completed">
                انجام‌شده ({formatNumber(completed.length)})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming" className="mt-4">
              {renderList(upcoming, "یادآور پیش‌رویی ندارید")}
            </TabsContent>
            <TabsContent value="overdue" className="mt-4">
              {renderList(overdue, "یادآور عقب‌افتاده‌ای ندارید")}
            </TabsContent>
            <TabsContent value="completed" className="mt-4">
              {renderList(completed, "یادآور انجام‌شده‌ای ندارید")}
            </TabsContent>
          </Tabs>
        </div>
      )}

      <ReminderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        reminder={editing}
        vehicles={vehicles}
        preset={preset}
      />
    </AppShell>
  );
}
