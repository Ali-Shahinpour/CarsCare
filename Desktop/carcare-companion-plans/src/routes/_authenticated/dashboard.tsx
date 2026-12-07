import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { UpgradeCard } from "@/components/upgrade-card";
import { useQuery } from "@tanstack/react-query";
import {
  Car,
  Wrench,
  BellRing,
  Wallet,
  Gauge,
  CalendarClock,
  AlertTriangle,
  Plus,
  Bell,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Sparkles,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  fetchProfile,
  fetchRecords,
  fetchReminders,
  fetchVehicles,
  profileKey,
  recordsKey,
  remindersKey,
  vehicleLabel,
  vehiclesKey,
  billingKey,
  fetchBillingStatus,
} from "@/lib/api";
import {
  daysUntil,
  formatCost,
  formatJalali,
  formatKm,
  formatNumber,
  relativeDayLabel,
} from "@/lib/format";
import { MaintenanceDialog } from "@/components/maintenance-dialog";
import { ReminderDialog } from "@/components/reminder-dialog";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "داشبورد هوشمند | مراقب خودرو CarsCare" },
      {
        name: "description",
        content: "نمای کلی وضعیت نگهداری خودروها، یادآورها و هزینه‌ها.",
      },
      { property: "og:title", content: "داشبورد مراقب خودرو" },
      { property: "og:description", content: "مدیریت و مانیتورینگ هوشمند خودروهای شما." },
    ],
  }),
  component: DashboardPage,
});

export default function DashboardPage() {
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);

  const profileQuery = useQuery({ queryKey: profileKey, queryFn: fetchProfile });
  const vehiclesQuery = useQuery({ queryKey: vehiclesKey, queryFn: () => fetchVehicles() });
  const recordsQuery = useQuery({ queryKey: recordsKey, queryFn: () => fetchRecords() });
  const billingQuery = useQuery({ queryKey: billingKey, queryFn: fetchBillingStatus });
  const remindersAllowed = billingQuery.data?.plan.reminders === true;
  const remindersQuery = useQuery({
    queryKey: remindersKey,
    queryFn: () => fetchReminders(),
    enabled: remindersAllowed,
  });
  const navigate = useNavigate();
  const openReminder = () => {
    if (remindersAllowed) setReminderOpen(true);
    else {
      toast.info("یادآورها در پلن رایگان قفل هستند. برای استفاده پلن خود را ارتقا دهید.");
      navigate({ to: "/billing" });
    }
  };

  const loading =
    vehiclesQuery.isLoading ||
    recordsQuery.isLoading ||
    billingQuery.isLoading ||
    (remindersAllowed && remindersQuery.isLoading) ||
    profileQuery.isLoading;
  const error =
    vehiclesQuery.error ?? recordsQuery.error ?? remindersQuery.error ?? profileQuery.error;

  const vehicles = vehiclesQuery.data ?? [];
  const records = recordsQuery.data ?? [];
  const reminders = remindersQuery.data ?? [];

  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const activeReminders = reminders.filter((r) => !r.completed);

  const isOverdue = (r: (typeof reminders)[number]) => {
    const days = r.target_date ? daysUntil(r.target_date) : null;
    const dateOverdue = days !== null ? days < 0 : false;
    const vehicle = vehicleById.get(r.vehicle_id);
    const mileageOverdue =
      r.target_mileage != null && vehicle != null
        ? vehicle.current_mileage >= r.target_mileage
        : false;
    return dateOverdue || mileageOverdue;
  };

  const overdue = activeReminders.filter(isOverdue);
  const upcoming = activeReminders
    .filter((r) => !isOverdue(r))
    .sort((a, b) => (a.target_date ?? "9999").localeCompare(b.target_date ?? "9999"));

  const totalCost = records.reduce((sum, r) => sum + (r.cost ? Number(r.cost) : 0), 0);
  const totalMileage = vehicles.reduce((sum, v) => sum + v.current_mileage, 0);
  const recentRecords = records.slice(0, 5);

  const fullName = profileQuery.data?.full_name?.trim() || "";
  const initials = fullName
    ? fullName
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
    : "کاربر";

  return (
    <AppShell
      title={`داشبورد`}
      description="نمای کلی وضعیت نگهداری و هزینه‌های خودروها"
      actions={
        <div className="flex items-center gap-3">
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Button
              onClick={() => setMaintenanceOpen(true)}
              className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-medium shadow-md shadow-indigo-500/20"
            >
              <Plus className="size-4 ml-1.5" />
              ثبت سرویس
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Button
              onClick={openReminder}
              variant="outline"
              className="border-indigo-200 text-indigo-700 hover:bg-indigo-50/80 bg-white"
            >
              <Bell className="size-4 ml-1.5" />
              یادآور جدید
            </Button>
          </motion.div>
        </div>
      }
    >
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => vehiclesQuery.refetch()} />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-8 pb-12"
        >
          {/* بنر هدر اصلی خوش‌آمدگویی */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700 p-8 text-white shadow-xl shadow-indigo-600/15">
            <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-48 w-48 rounded-full bg-indigo-900/30 blur-2xl" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-white/40 shadow-lg bg-white/20 text-white font-extrabold text-xl backdrop-blur-md">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                      سلام، {fullName || "کاربر گرامی"}! 👋
                    </h1>
                    <Sparkles className="size-5 text-amber-300 animate-pulse" />
                  </div>
                  <p className="text-blue-100 mt-1.5 text-sm md:text-base font-normal">
                    وضعیت فنی و دوره‌های سرویس خودروهای شما به صورت مستمر تحت نظارت است.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    onClick={() => setMaintenanceOpen(true)}
                    className="bg-white text-indigo-700 hover:bg-slate-50 font-bold shadow-md transition-all"
                  >
                    <Plus className="size-4 ml-1" />
                    ثبت سرویس سریع
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    onClick={openReminder}
                    variant="outline"
                    className="border-white/30 text-white bg-white/10 hover:bg-white/20 backdrop-blur-md transition-all"
                  >
                    <Bell className="size-4 ml-1" />
                    افزودن یادآور
                  </Button>
                </motion.div>
              </div>
            </div>
          </div>

          {/* اطلاعات سریع کاربری و اشتراک */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                <ShieldCheck className="size-5" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-slate-500">ایمیل حساب کاربری</p>
                <p className="text-sm font-semibold text-slate-800 truncate" dir="ltr">
                  {profileQuery.data?.email || "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <div className="p-3 rounded-xl bg-violet-50 text-violet-600">
                <Calendar className="size-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">شماره تماس</p>
                <p className="text-sm font-semibold text-slate-800" dir="ltr">
                  {profileQuery.data?.phone || "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                  <Zap className="size-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">سطح دسترسی</p>
                  <p className="text-sm font-bold text-emerald-600">
                    پلن {billingQuery.data?.plan.name ?? "پایه"}
                  </p>
                </div>
              </div>
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
              >
                <Link to="/vehicles">
                  خودروها
                  <ArrowRight className="size-4 mr-1" />
                </Link>
              </Button>
            </div>
          </div>

          {/* کارت‌های آماری چهارگانه با گرادیانت‌های زنده و خوانا */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* مجموع هزینه‌ها */}
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 350, damping: 22 }}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white shadow-lg shadow-orange-500/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-100 text-xs font-medium uppercase tracking-wider">
                    مجموع مخارج
                  </p>
                  <h3 className="text-2xl font-black mt-2 tracking-tight">
                    {formatCost(totalCost)}
                  </h3>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
                  <Wallet className="size-6 text-white" />
                </div>
              </div>
            </motion.div>

            {/* یادآورهای فعال */}
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 350, damping: 22 }}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 p-6 text-white shadow-lg shadow-blue-500/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-cyan-100 text-xs font-medium uppercase tracking-wider">
                    یادآورهای فعال
                  </p>
                  <h3 className="text-3xl font-black mt-2 tracking-tight">
                    {formatNumber(activeReminders.length)}
                  </h3>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
                  <BellRing className="size-6 text-white" />
                </div>
              </div>
            </motion.div>

            {/* سوابق تعمیرات */}
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 350, damping: 22 }}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-lg shadow-emerald-500/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-100 text-xs font-medium uppercase tracking-wider">
                    سوابق سرویس
                  </p>
                  <h3 className="text-3xl font-black mt-2 tracking-tight">
                    {formatNumber(records.length)}
                  </h3>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
                  <Wrench className="size-6 text-white" />
                </div>
              </div>
            </motion.div>

            {/* تعداد خودروها */}
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 350, damping: 22 }}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 p-6 text-white shadow-lg shadow-purple-500/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-xs font-medium uppercase tracking-wider">
                    تعداد خودروها
                  </p>
                  <h3 className="text-3xl font-black mt-2 tracking-tight">
                    {formatNumber(vehicles.length)}
                  </h3>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
                  <Car className="size-6 text-white" />
                </div>
              </div>
            </motion.div>
          </div>

          {vehicles.length === 0 ? (
            <EmptyState
              title="هنوز خودرویی ثبت نکرده‌اید"
              description="برای مشاهده آمار، تاریخچه سرویس و یادآورها، نخست خودروی خود را اضافه کنید."
              action={
                <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white font-medium">
                  <Link to="/vehicles">افزودن خودرو</Link>
                </Button>
              }
            />
          ) : (
            <>
              {/* بخش خودروهای من */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-6 bg-indigo-600 rounded-full inline-block" />
                    <h2 className="text-xl font-bold text-slate-900 tracking-wide">خودروهای من</h2>
                  </div>
                  <Link to="/vehicles">
                    <Button variant="ghost" className="text-slate-600 hover:text-slate-900">
                      مشاهده همه
                      <ArrowRight className="size-4 mr-1" />
                    </Button>
                  </Link>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {vehicles.map((v) => (
                    <motion.div key={v.id} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
                      <Card className="rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all bg-white overflow-hidden">
                        <CardHeader className="pb-3 border-b border-slate-100">
                          <CardTitle className="flex items-center justify-between text-base">
                            <span className="font-bold text-slate-800">{vehicleLabel(v)}</span>
                            {v.year && (
                              <Badge
                                variant="secondary"
                                className="bg-indigo-50 text-indigo-700 border border-indigo-200/50"
                              >
                                مدل {formatNumber(v.year)}
                              </Badge>
                            )}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 pt-4 text-sm text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-slate-500">
                              <Gauge className="size-4 text-indigo-500" /> پیمایش کنونی:
                            </span>
                            <span className="font-semibold text-slate-800">
                              {formatKm(v.current_mileage)}
                            </span>
                          </div>
                          {v.plate_number && (
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">شماره پلاک:</span>
                              <span className="font-mono text-slate-800 font-bold bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                                {v.plate_number}
                              </span>
                            </div>
                          )}
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="mt-3 w-full rounded-xl text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-medium"
                          >
                            <Link to="/vehicles/$vehicleId" params={{ vehicleId: v.id }}>
                              جزئیات و پرونده خودرو
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500 font-medium">
                  مجموع کیلومتر ثبت‌شده ناوگان: {formatKm(totalMileage)}
                </p>
              </section>

              {/* سرویس‌های عقب‌افتاده و پیش‌رو */}
              {!remindersAllowed ? (
                <UpgradeCard
                  title="یادآورها و سرویس‌های پیش‌رو قفل است"
                  description="در پلن رایگان یادآور سرویس ندارید. با ارتقای پلن، سرویس‌های عقب‌افتاده و پیش‌رو بر اساس تاریخ و کیلومتر اینجا نمایش داده می‌شوند."
                />
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* سرویس‌های عقب‌افتاده */}
                  <Card className="rounded-2xl border-rose-200 bg-white shadow-sm">
                    <CardHeader className="pb-3 border-b border-rose-50">
                      <CardTitle className="flex items-center gap-2 text-base text-rose-600 font-bold">
                        <AlertTriangle className="size-5 text-rose-600" /> سرویس‌های عقب‌افتاده
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      {overdue.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center">
                          <ShieldCheck className="size-8 text-emerald-500 mb-2" />
                          <p className="text-sm font-medium text-slate-600">
                            سرویس عقب‌افتاده‌ای ندارید. همه چیز مرتب است! 🎉
                          </p>
                        </div>
                      ) : (
                        <ul className="grid gap-3">
                          {overdue.map((r) => (
                            <li
                              key={r.id}
                              className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 text-sm"
                            >
                              <div className="flex items-center justify-between">
                                <p className="font-bold text-slate-900">{r.title}</p>
                                <Badge
                                  variant="destructive"
                                  className="bg-rose-600 text-white text-[11px]"
                                >
                                  معوق
                                </Badge>
                              </div>
                              <p className="text-slate-600 mt-1 text-xs">
                                {vehicleLabel(vehicleById.get(r.vehicle_id))}
                              </p>
                              {r.target_date && (
                                <p className="text-rose-600 font-semibold mt-2 text-xs">
                                  سررسید تاریخ: {relativeDayLabel(r.target_date)}
                                </p>
                              )}
                              {r.target_mileage != null && (
                                <p className="text-rose-600 font-semibold mt-1 text-xs">
                                  کیلومتر هدف: {formatKm(r.target_mileage)}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  {/* سرویس‌های پیش‌رو */}
                  <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
                    <CardHeader className="pb-3 border-b border-slate-100">
                      <CardTitle className="flex items-center gap-2 text-base text-slate-900 font-bold">
                        <CalendarClock className="size-5 text-indigo-600" /> سرویس‌های پیش‌رو
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      {upcoming.length === 0 ? (
                        <p className="text-sm text-slate-500 py-6 text-center">
                          یادآور فعالی برای آینده ثبت نشده است.{" "}
                          <Link
                            to="/reminders"
                            className="text-indigo-600 hover:underline font-semibold"
                          >
                            افزودن یادآور
                          </Link>
                        </p>
                      ) : (
                        <ul className="grid gap-3">
                          {upcoming.slice(0, 5).map((r) => {
                            const vehicle = vehicleById.get(r.vehicle_id);
                            const remainingKm =
                              r.target_mileage != null && vehicle
                                ? r.target_mileage - vehicle.current_mileage
                                : null;
                            return (
                              <li
                                key={r.id}
                                className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 text-sm hover:border-slate-300 transition-colors"
                              >
                                <div className="flex items-center justify-between">
                                  <p className="font-bold text-slate-900">{r.title}</p>
                                  {remainingKm !== null && (
                                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                      {formatKm(remainingKm)} مانده
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-600 mt-1 text-xs">
                                  {vehicleLabel(vehicle)}
                                </p>
                                {r.target_date && (
                                  <p className="text-slate-600 font-medium mt-1 text-xs">
                                    {formatJalali(r.target_date)} —{" "}
                                    {relativeDayLabel(r.target_date)}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* آخرین سرویس‌ها */}
              <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center justify-between">
                    <span>آخرین سرویس‌ها</span>
                    <Link
                      to="/maintenance"
                      className="text-xs font-normal text-indigo-600 hover:underline"
                    >
                      مشاهده همه
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  {recentRecords.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      هنوز سرویسی ثبت نشده است.{" "}
                      <Link
                        to="/maintenance"
                        className="text-indigo-600 hover:underline font-semibold"
                      >
                        ثبت سرویس
                      </Link>
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {recentRecords.map((r) => (
                        <li
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm hover:bg-slate-50/80 px-2 rounded-lg transition-colors"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{r.title}</p>
                            <p className="text-slate-500 mt-0.5 text-xs">
                              {vehicleLabel(vehicleById.get(r.vehicle_id))} · {r.service_type}
                            </p>
                          </div>
                          <div className="text-start">
                            <p className="text-xs text-slate-500">{formatJalali(r.service_date)}</p>
                            <p className="text-indigo-600 font-bold mt-0.5">{formatCost(r.cost)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </motion.div>
      )}

      {/* دیالوگ‌های ثبت سرویس و یادآور */}
      <MaintenanceDialog
        open={maintenanceOpen}
        onOpenChange={setMaintenanceOpen}
        record={null}
        vehicles={vehicles}
      />
      <ReminderDialog
        open={reminderOpen}
        onOpenChange={setReminderOpen}
        reminder={null}
        vehicles={vehicles}
      />
    </AppShell>
  );
}
