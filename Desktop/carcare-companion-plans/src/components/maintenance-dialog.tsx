import { showApiError } from "@/lib/upgrade-toast";
import { useEffect, useState } from "react";
import DatePicker, { type DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createRecord,
  recordsKey,
  SERVICE_TYPES,
  updateRecord,
  vehicleLabel,
  vehiclesKey,
  type MaintenanceRecord,
  type Vehicle,
} from "@/lib/api";
import { parseJalaliToIso, toJalaliString, todayJalali, todayIso } from "@/lib/format";
const COMMON_SERVICES = [
  // --- سرویس‌های اصلی و پرتکرار قبلی ---
  "تعویض روغن موتور و فیلتر",
  "تعویض روغن گیربکس",
  "تعویض فیلتر هوا و کابین",
  "تعویض لنت ترمز",
  "تعویض تسمه تایم",
  "تعویض شمع‌ها",
  "سرویس سیستم تعلیق و جلوبندی",
  "تعویض لاستیک",

  // --- سرویس‌ها و تعویض‌های دوره‌ای اضافه شده از لیست جامع ---
  "تعویض فیلتر روغن موتور",
  "صافی و فیلتر بنزین",
  "تعویض روغن هیدرولیک فرمان",
  "تعویض لنت ترمز چرخ عقب",
  "تعویض دیسک ترمز چرخ‌ها",
  "تعویض روغن ترمز",
  "تعویض کمک‌فنر جلو و عقب",
  "تعویض بلبرینگ چرخ",
  "تعویض گردگیر پلوس و جعبه فرمان",
  "تعویض سرپلوس و مشعلی پلوس",
  "تعویض وایر شمع و کوئل",
  "تعویض باتری خودرو",
  "تعویض لامپ چراغ جلو و هدلایت",
  "تخلیه و تعویض ضدیخ و ضدجوش",
  "تعویض ترموستات و پوسته",
  "تعویض واترپمپ (پمپ آب)",
  "تعویض رادیاتور آب موتور",
  "تعویض شیلنگ‌های رادیاتور و بخاری",
  "تعویض تسمه دینام و هرزگردها",
  "تعویض کیت دیسک و صفحه کلاچ",
  "تعویض دسته‌موتور و دسته‌گیربکس",
  "تعویض واشر سرسیلندر",
  "تعویض مغزی پمپ بنزین",
  "تعویض تیغه برف‌پاک‌کن",
];

type Errors = Partial<
  Record<"vehicle_id" | "service_type" | "title" | "service_date" | "mileage" | "cost", string>
>;

export function MaintenanceDialog({
  open,
  onOpenChange,
  record,
  vehicles,
  defaultVehicleId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: MaintenanceRecord | null;
  vehicles: Vehicle[];
  defaultVehicleId?: string;
}) {
  const queryClient = useQueryClient();
  const [vehicleId, setVehicleId] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [title, setTitle] = useState("");
  const [serviceDate, setServiceDate] = useState("");
  const [mileage, setMileage] = useState("");
  const [cost, setCost] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setVehicleId(record?.vehicle_id ?? defaultVehicleId ?? vehicles[0]?.id ?? "");
    setServiceType(record?.service_type ?? "");
    setTitle(record?.title ?? "");

    if (record?.service_date) {
      setServiceDate(toJalaliString(record.service_date));
    } else {
      setServiceDate(todayJalali());
    }

    setMileage(record?.mileage != null ? String(record.mileage) : "");
    setCost(record?.cost != null ? String(record.cost) : "");
    setDescription(record?.description ?? "");
    setNotes(record?.notes ?? "");
    setErrors({});
  }, [open, record, vehicles, defaultVehicleId]);

  const mutation = useMutation({
    mutationFn: async () => {
      const isoDate = parseJalaliToIso(serviceDate.trim()) || todayIso();
      const input = {
        vehicle_id: vehicleId,
        service_type: serviceType,
        title: title.trim(),
        description: description.trim() || null,
        service_date: isoDate,
        mileage: mileage ? Number(mileage) : null,
        cost: cost ? Number(cost) : null,
        notes: notes.trim() || null,
      };
      return record ? updateRecord(record.id, input) : createRecord(input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey });
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      toast.success(record ? "سرویس ویرایش شد." : "سرویس ثبت شد.");
      onOpenChange(false);
    },
    onError: (error: Error) => showApiError(error),
  });

  function validate(): boolean {
    const next: Errors = {};
    if (!vehicleId) next.vehicle_id = "خودرو را انتخاب کنید.";
    if (!serviceType) next.service_type = "نوع سرویس را انتخاب کنید.";
    if (!title.trim()) next.title = "عنوان سرویس را وارد کنید.";

    const dateVal = serviceDate.trim();
    if (!dateVal) {
      next.service_date = "تاریخ سرویس را وارد کنید.";
    } else {
      const normalized = dateVal.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
      const pattern = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/;
      if (!pattern.test(normalized)) {
        next.service_date = "فرمت تاریخ باید به صورت ۱۴۰۳/۰۸/۲۵ باشد.";
      }
    }

    if (mileage !== "" && (!Number.isFinite(Number(mileage)) || Number(mileage) < 0)) {
      next.mileage = "کیلومتر کارکرد را به درستی وارد کنید.";
    }

    if (cost !== "" && (!Number.isFinite(Number(cost)) || Number(cost) < 0)) {
      next.cost = "هزینه را به درستی وارد کنید.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader className="text-start">
          <DialogTitle>{record ? "ویرایش سرویس و تعمیر" : "ثبت سرویس جدید"}</DialogTitle>
          <DialogDescription>جزئیات سرویس انجام شده را وارد کنید.</DialogDescription>
        </DialogHeader>

        <form
          className="grid max-h-[65vh] gap-4 overflow-y-auto px-1 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (validate()) mutation.mutate();
          }}
        >
          <div className="grid gap-2 sm:col-span-2">
            <Label>خودرو *</Label>
            <Select value={vehicleId} onValueChange={setVehicleId}>
              <SelectTrigger>
                <SelectValue placeholder="انتخاب خودرو" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {vehicleLabel(v)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.vehicle_id && <p className="text-xs text-destructive">{errors.vehicle_id}</p>}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label>نوع سرویس *</Label>
            <Select value={serviceType} onValueChange={setServiceType}>
              <SelectTrigger>
                <SelectValue placeholder="انتخاب نوع سرویس" />
              </SelectTrigger>
              <SelectContent>
                {SERVICE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.service_type && (
              <p className="text-xs text-destructive">{errors.service_type}</p>
            )}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="service-title">عنوان سرویس *</Label>
            <Input
              id="service-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً تعویض روغن و فیلتر در تعمیرگاه مرکزی"
              list="common-services"
            />
            <datalist id="common-services">
              {COMMON_SERVICES.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="service-date">تاریخ سرویس (شمسی) *</Label>
            <DatePicker
              id="service-date"
              value={serviceDate}
              onChange={(date: DateObject | null) => {
                setServiceDate(date ? date.format("YYYY/MM/DD") : "");
              }}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              format="YYYY/MM/DD"
              containerClassName="w-full"
              inputClass="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-right font-mono"
              placeholder="۱۴۰۳/۰۸/۲۵"
              zIndex={1000}
            />
            {errors.service_date && (
              <p className="text-xs text-destructive">{errors.service_date}</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="service-mileage">کیلومتر خودرو</Label>
            <Input
              id="service-mileage"
              inputMode="numeric"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              placeholder="مثلاً 125000"
            />
            {errors.mileage && <p className="text-xs text-destructive">{errors.mileage}</p>}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="service-cost">هزینه (تومان)</Label>
            <Input
              id="service-cost"
              inputMode="numeric"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="مثلاً 2500000"
            />
            {errors.cost && <p className="text-xs text-destructive">{errors.cost}</p>}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="service-description">توضیحات</Label>
            <Textarea
              id="service-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="نام تعمیرگاه، قطعات تعویضی یا نکات دیگر..."
              rows={2}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="service-notes">یادداشت</Label>
            <Textarea
              id="service-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
              {record ? "ذخیره تغییرات" : "ثبت سرویس"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
