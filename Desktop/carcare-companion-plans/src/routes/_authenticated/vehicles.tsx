import { useState } from "react";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Gauge } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { VehicleDialog } from "@/components/vehicle-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { deleteVehicle, fetchVehicles, vehicleLabel, vehiclesKey, type Vehicle } from "@/lib/api";
import { formatJalali, formatKm, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/vehicles")({
  head: () => ({
    meta: [
      { title: "خودروهای من | مراقب خودرو" },
      { name: "description", content: "افزودن، ویرایش و حذف خودروها و به‌روزرسانی کیلومتر فعلی." },
      { property: "og:title", content: "خودروهای من در مراقب خودرو" },
      { property: "og:description", content: "مدیریت کامل خودروهای شخصی و کیلومتر آن‌ها." },
    ],
  }),
  component: VehiclesLayout,
});

function VehiclesLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/vehicles") return <Outlet />;
  return <VehiclesPage />;
}

function VehiclesPage() {
  const queryClient = useQueryClient();
  const vehiclesQuery = useQuery({ queryKey: vehiclesKey, queryFn: () => fetchVehicles() });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Vehicle | null>(null);

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteVehicle(id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("خودرو حذف شد.");
      setPendingDelete(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const vehicles = vehiclesQuery.data ?? [];

  return (
    <AppShell
      title="خودروهای من"
      description="خودروها را مدیریت و کیلومتر فعلی را به‌روز کنید."
      actions={
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" /> افزودن خودرو
        </Button>
      }
    >
      {vehiclesQuery.isLoading ? (
        <LoadingState />
      ) : vehiclesQuery.error ? (
        <ErrorState
          message={(vehiclesQuery.error as Error).message}
          onRetry={() => vehiclesQuery.refetch()}
        />
      ) : vehicles.length === 0 ? (
        <EmptyState
          title="هیچ خودرویی ثبت نشده است"
          description="اولین خودروی خود را اضافه کنید تا بتوانید سرویس‌ها و یادآورها را ثبت کنید."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" /> افزودن خودرو
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle) => (
            <Card key={vehicle.id}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{vehicleLabel(vehicle)}</span>
                  {vehicle.year && <Badge variant="secondary">سال تولید {vehicle.year}</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Gauge className="size-4" /> {formatKm(vehicle.current_mileage)}
                </span>
                {vehicle.plate_number && <span>پلاک: {vehicle.plate_number}</span>}
                {vehicle.purchase_date && (
                  <span>تاریخ خرید: {formatJalali(vehicle.purchase_date)}</span>
                )}

                <div className="mt-2 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/vehicles/$vehicleId" params={{ vehicleId: vehicle.id }}>
                      جزئیات
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(vehicle);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="size-4" /> ویرایش
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => setPendingDelete(vehicle)}
                  >
                    <Trash2 className="size-4" /> حذف
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <VehicleDialog open={dialogOpen} onOpenChange={setDialogOpen} vehicle={editing} />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>حذف خودرو</AlertDialogTitle>
            <AlertDialogDescription>
              با حذف «{vehicleLabel(pendingDelete ?? undefined)}» همه سرویس‌ها و یادآورهای مربوط به
              آن نیز حذف می‌شوند. این عمل قابل بازگشت نیست.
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
