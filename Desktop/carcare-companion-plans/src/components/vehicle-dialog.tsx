import { showApiError } from "@/lib/upgrade-toast";
import { useEffect, useState } from "react";
import { parseJalaliToIso, toJalaliString } from "@/lib/format";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createVehicle, updateVehicle, vehiclesKey, type Vehicle } from "@/lib/api";

type Errors = Partial<Record<"brand" | "model" | "year" | "current_mileage", string>>;

const CURRENT_SHAMSI_YEAR = parseInt(
  new Intl.DateTimeFormat("fa-IR-u-nu-latn", { year: "numeric" }).format(new Date()),
  10,
);

export function VehicleDialog({
  open,
  onOpenChange,
  vehicle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle | null;
}) {
  const queryClient = useQueryClient();
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [plate, setPlate] = useState("");
  const [mileage, setMileage] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setBrand(vehicle?.brand ?? "");
    setModel(vehicle?.model ?? "");
    setYear(vehicle?.year ? String(vehicle.year) : "");
    setPlate(vehicle?.plate_number ?? "");
    setMileage(vehicle ? String(vehicle.current_mileage) : "");
    setPurchaseDate(vehicle?.purchase_date ? toJalaliString(vehicle.purchase_date) : "");

    setErrors({});
  }, [open, vehicle]);

  const mutation = useMutation({
    mutationFn: async () => {
      const input = {
        brand: brand.trim(),
        model: model.trim(),
        year: year ? Number(year) : null,
        plate_number: plate.trim() || null,
        current_mileage: mileage ? Number(mileage) : 0,
        purchase_date: purchaseDate ? parseJalaliToIso(purchaseDate.trim()) : null,
      };
      return vehicle ? updateVehicle(vehicle.id, input) : createVehicle(input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      toast.success(vehicle ? "خودرو با موفقیت ویرایش شد." : "خودرو با موفقیت افزوده شد.");
      onOpenChange(false);
    },
    onError: (error: Error) => showApiError(error),
  });

  function validate(): boolean {
    const next: Errors = {};
    if (brand.trim().length < 2) next.brand = "نام برند را وارد کنید (حداقل ۲ حرف).";
    if (model.trim().length < 1) next.model = "مدل خودرو را وارد کنید.";
    if (year) {
      const y = Number(year);
      if (!Number.isInteger(y) || y < 1300 || y > CURRENT_SHAMSI_YEAR + 1) {
        next.year = "سال تولید معتبر نیست.";
      }
    }
    if (mileage) {
      const km = Number(mileage);
      if (!Number.isFinite(km) || km < 0) next.current_mileage = "کیلومتر باید عددی مثبت باشد.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle>{vehicle ? "ویرایش خودرو" : "افزودن خودرو"}</DialogTitle>
          <DialogDescription>اطلاعات خودرو را کامل وارد کنید.</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (validate()) mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="brand">برند *</Label>
            <Input
              id="brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="مثلاً پژو"
            />
            {errors.brand && <p className="text-xs text-destructive">{errors.brand}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="model">مدل *</Label>
            <Input
              id="model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="مثلاً ۲۰۶ تیپ ۵"
            />
            {errors.model && <p className="text-xs text-destructive">{errors.model}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="year">سال تولید</Label>
            <Input
              id="year"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="مثلاً 2018"
            />
            {errors.year && <p className="text-xs text-destructive">{errors.year}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="plate">شماره پلاک</Label>
            <Input
              id="plate"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="۱۲ ب ۳۴۵ ایران ۱۰"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="mileage">کیلومتر فعلی</Label>
            <Input
              id="mileage"
              inputMode="numeric"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              placeholder="مثلاً 120000"
            />
            {errors.current_mileage && (
              <p className="text-xs text-destructive">{errors.current_mileage}</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="purchase">تاریخ خرید (شمسی)</Label>
            <Input
              id="purchase"
              type="text"
              dir="ltr"
              className="text-right font-mono"
              placeholder="1402/05/10"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
              {vehicle ? "ذخیره تغییرات" : "افزودن خودرو"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
