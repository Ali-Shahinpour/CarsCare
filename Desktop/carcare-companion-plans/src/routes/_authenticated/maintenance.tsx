import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { MaintenanceDialog } from "@/components/maintenance-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  deleteRecord,
  fetchRecords,
  fetchVehicles,
  recordsKey,
  vehicleLabel,
  vehiclesKey,
  type MaintenanceRecord,
} from "@/lib/api";
import { formatCost, formatJalali, formatKm, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/maintenance")({
  head: () => ({
    meta: [
      { title: "سرویس‌ها و تعمیرات | مراقب خودرو" },
      { name: "description", content: "ثبت و مدیریت تاریخچه سرویس‌ها، تعمیرات و هزینه‌های خودرو." },
      { property: "og:title", content: "سرویس‌ها و تعمیرات در مراقب خودرو" },
      { property: "og:description", content: "تاریخچه کامل سرویس و هزینه‌های نگهداری خودرو." },
    ],
  }),
  component: MaintenancePage,
});

function MaintenancePage() {
  const queryClient = useQueryClient();
  const vehiclesQuery = useQuery({ queryKey: vehiclesKey, queryFn: () => fetchVehicles() });
  const recordsQuery = useQuery({ queryKey: recordsKey, queryFn: () => fetchRecords() });

  const [filter, setFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MaintenanceRecord | null>(null);

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("سرویس حذف شد.");
      setPendingDelete(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const vehicles = vehiclesQuery.data ?? [];
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const all = recordsQuery.data ?? [];
  const records = filter === "all" ? all : all.filter((r) => r.vehicle_id === filter);
  const totalCost = records.reduce((sum, r) => sum + (r.cost ? Number(r.cost) : 0), 0);

  return (
    <AppShell
      title="سرویس‌ها و تعمیرات"
      description="تاریخچه کامل سرویس‌های خودروهای شما"
      actions={
        <div className="flex flex-col gap-2">
          {/* استایل درون‌خطی برای انیمیشن ویبره ملایم هر ۲ ثانیه */}
          <style>{`
            @keyframes subtle-vibrate {
              0%, 100% { transform: translateX(0); }
              20% { transform: translateX(-2px) rotate(-1deg); }
              40% { transform: translateX(2px) rotate(1deg); }
              60% { transform: translateX(-2px) rotate(-1deg); }
              80% { transform: translateX(2px) rotate(1deg); }
            }
            .vibrate-btn {
              animation: subtle-vibrate 0.6s ease-in-out infinite;
              animation-delay: 1.4s; /* وقفه بین لرزش‌ها برای اینکه هر ۲ ثانیه حس شود */
            }
          `}</style>

          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            disabled={vehicles.length === 0}
          >
            <Plus className="size-4" /> ثبت سرویس
          </Button>

          {vehicles.length > 0 && (
            <Button
              asChild
              variant="outline"
              className="vibrate-btn border-primary/60 text-primary hover:bg-primary/10"
            >
              <Link
                to="/recommendations"
                search={{
                  vehicleId: filter === "all" ? (vehicles[0]?.id ?? "") : filter,
                }}
              >
                <Sparkles className="size-4 animate-pulse text-amber-500" />
                پیشنهاد خرید اقلام مصرفی برای خودروی شما
              </Link>
            </Button>
          )}
        </div>
      }
    >
      {vehiclesQuery.isLoading || recordsQuery.isLoading ? (
        <LoadingState />
      ) : recordsQuery.error || vehiclesQuery.error ? (
        <ErrorState
          message={((recordsQuery.error ?? vehiclesQuery.error) as Error).message}
          onRetry={() => {
            recordsQuery.refetch();
            vehiclesQuery.refetch();
          }}
        />
      ) : vehicles.length === 0 ? (
        <EmptyState
          title="ابتدا خودرو اضافه کنید"
          description="برای ثبت سرویس، نخست باید حداقل یک خودرو داشته باشید."
          action={
            <Button asChild>
              <Link to="/vehicles">افزودن خودرو</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-64">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه خودروها</SelectItem>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {vehicleLabel(v)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">
              {formatNumber(records.length)} سرویس · مجموع {formatCost(totalCost)}
            </p>
          </div>

          {records.length === 0 ? (
            <EmptyState
              title="سرویسی یافت نشد"
              description="برای این انتخاب هنوز سرویسی ثبت نشده است."
              action={
                <Button
                  onClick={() => {
                    setEditing(null);
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="size-4" /> ثبت سرویس
                </Button>
              }
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y">
                  {records.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                      <div className="min-w-40 flex-1">
                        <p className="font-medium text-foreground">{r.title}</p>
                        <p className="text-muted-foreground">
                          {vehicleLabel(vehicleById.get(r.vehicle_id))} · {r.service_type}
                        </p>
                        {r.description && (
                          <p className="mt-1 text-muted-foreground">{r.description}</p>
                        )}
                        {r.notes && (
                          <p className="mt-1 text-xs text-muted-foreground">یادداشت: {r.notes}</p>
                        )}
                      </div>
                      <div className="text-muted-foreground">
                        <p>{formatJalali(r.service_date)}</p>
                        {r.mileage != null && <p>{formatKm(r.mileage)}</p>}
                        <p className="font-medium text-foreground">{formatCost(r.cost)}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(r);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setPendingDelete(r)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <MaintenanceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        record={editing}
        vehicles={vehicles}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>حذف سرویس</AlertDialogTitle>
            <AlertDialogDescription>
              «{pendingDelete?.title}» برای همیشه حذف می‌شود. این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && removeMutation.mutate(pendingDelete.id)}
              disabled={removeMutation.isPending}
            >
              {removeMutation.isPending ? "در حال حذف…" : "حذف"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
