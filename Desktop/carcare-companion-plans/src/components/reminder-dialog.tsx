import { useEffect, useMemo, useRef, useState } from "react";
import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ClipboardCheck,
  Cog,
  Droplets,
  FileText,
  ImageUp,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react";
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
  createReminder,
  deleteReminderAttachment,
  fileUrl,
  isPdfFile,
  remindersKey,
  updateReminder,
  uploadReminderAttachment,
  vehicleLabel,
  vehiclesKey,
  type Reminder,
  type ReminderType,
  type Vehicle,
} from "@/lib/api";
import { parseJalaliToIso, toJalaliString, todayJalali } from "@/lib/format";
import { showApiError } from "@/lib/upgrade-toast";
import { UploadProgressPanel, uploadKindFor } from "@/components/upload-animations";

const REMINDER_TYPES: { value: ReminderType; label: string }[] = [
  { value: "date", label: "فقط تاریخ" },
  { value: "mileage", label: "فقط کیلومتر" },
  { value: "both", label: "تاریخ یا کیلومتر (هرکدام زودتر)" },
];

export function reminderTypeLabel(type: ReminderType | string): string {
  return REMINDER_TYPES.find((t) => t.value === type)?.label ?? String(type);
}

export type ReminderQuickPresetId =
  | "third_party_insurance"
  | "body_insurance"
  | "inspection"
  | "oil_change"
  | "timing_belt";

type QuickPreset = {
  id: ReminderQuickPresetId;
  title: string;
  type: ReminderType;
  description: string;
  addMonths?: number;
  addMileage?: number;
  icon: LucideIcon;
  /** برای مدارکی که عکسشان مهم است، بخش آپلود برجسته می‌شود */
  document?: boolean;
};

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: "third_party_insurance",
    title: "بیمه شخص ثالث",
    type: "date",
    description: "تمدید سالانه بیمه شخص ثالث",
    addMonths: 12,
    icon: ShieldCheck,
    document: true,
  },
  {
    id: "body_insurance",
    title: "بیمه بدنه",
    type: "date",
    description: "تمدید سالانه بیمه بدنه خودرو",
    addMonths: 12,
    icon: ShieldAlert,
    document: true,
  },
  {
    id: "inspection",
    title: "معاینه فنی",
    type: "date",
    description: "دریافت یا تمدید گواهی معاینه فنی",
    addMonths: 12,
    icon: ClipboardCheck,
    document: true,
  },
  {
    id: "oil_change",
    title: "تعویض روغن موتور و فیلترها",
    type: "both",
    description: "سرویس دوره‌ای روغن و فیلترها",
    addMonths: 6,
    addMileage: 5000,
    icon: Droplets,
  },
  {
    id: "timing_belt",
    title: "تسمه تایم",
    type: "mileage",
    description: "بررسی و تعویض کیت تسمه تایم",
    addMileage: 60000,
    icon: Cog,
  },
];

const MAX_FILE_MB = 8;
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

type Errors = Partial<
  Record<"vehicle_id" | "title" | "target_date" | "target_mileage" | "file", string>
>;

export function ReminderDialog({
  open,
  onOpenChange,
  reminder,
  vehicles,
  defaultVehicleId,
  preset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reminder: Reminder | null;
  vehicles: Vehicle[];
  defaultVehicleId?: string;
  /** با باز شدن دیالوگ این الگو خودکار اعمال می‌شود (مثلاً دکمه «ثبت بیمه ثالث») */
  preset?: ReminderQuickPresetId | null;
}) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [vehicleId, setVehicleId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ReminderType>("date");
  const [targetDate, setTargetDate] = useState("");
  const [targetMileage, setTargetMileage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [activePreset, setActivePreset] = useState<QuickPreset | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);

  const vehicle = vehicles.find((v) => v.id === vehicleId);

  function applyPreset(p: QuickPreset, baseVehicle: Vehicle | undefined = vehicle) {
    setTitle(p.title);
    setDescription(p.description);
    setType(p.type);
    setActivePreset(p);
    if (p.addMonths) {
      const d = new DateObject({ calendar: persian, locale: persian_fa });
      d.add(p.addMonths, "months");
      setTargetDate(d.format("YYYY/MM/DD"));
    }
    if (p.addMileage) {
      setTargetMileage(String((baseVehicle?.current_mileage ?? 0) + p.addMileage));
    } else if (p.type === "date") {
      setTargetMileage("");
    }
    setErrors((e) => ({ ...e, title: undefined, target_date: undefined, target_mileage: undefined }));
  }

  useEffect(() => {
    if (!open) return;
    const vId = reminder?.vehicle_id ?? defaultVehicleId ?? vehicles[0]?.id ?? "";
    setVehicleId(vId);
    setTitle(reminder?.title ?? "");
    setDescription(reminder?.description ?? "");
    setType(reminder?.reminder_type ?? "date");
    setTargetDate(reminder?.target_date ? toJalaliString(reminder.target_date) : todayJalali());
    setTargetMileage(reminder?.target_mileage == null ? "" : String(reminder.target_mileage));
    setFile(null);
    setRemoveAttachment(false);
    setActivePreset(null);
    setErrors({});
    setUploadPercent(null);
    if (!reminder && preset) {
      const p = QUICK_PRESETS.find((x) => x.id === preset);
      if (p) applyPreset(p, vehicles.find((v) => v.id === vId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reminder, vehicles, defaultVehicleId, preset]);

  const previewUrl = useMemo(
    () => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const existingAttachment = !removeAttachment ? (reminder?.attachment_path ?? null) : null;
  const showDate = type === "date" || type === "both";
  const showMileage = type === "mileage" || type === "both";
  const isDocument =
    activePreset?.document || /بیمه|معاینه|ثالث|بدنه/.test(title) || !!existingAttachment;

  const dateValue = targetDate
    ? new DateObject({ date: targetDate, calendar: persian, locale: persian_fa, format: "YYYY/MM/DD" })
    : null;

  const mutation = useMutation({
    mutationFn: async () => {
      const isoDate = type === "mileage" ? null : parseJalaliToIso(targetDate.trim()) || null;
      const input = {
        vehicle_id: vehicleId,
        title: title.trim(),
        description: description.trim() || null,
        reminder_type: type,
        target_date: isoDate,
        target_mileage: type === "date" || !targetMileage ? null : Number(targetMileage),
      };
      const saved = reminder ? await updateReminder(reminder.id, input) : await createReminder(input);

      // ذخیره یادآور موفق بوده؛ خطای آپلود جدا اطلاع داده می‌شود تا داده از دست نرود
      let uploadFailed: Error | null = null;
      try {
        if (file) {
          setUploadPercent(0);
          // حداقل یک دور کامل انیمیشن نمایش داده می‌شود
          await Promise.all([
            uploadReminderAttachment(saved.id, file, setUploadPercent),
            new Promise((r) => setTimeout(r, 4200)),
          ]);
          setUploadPercent(100);
        }
        else if (removeAttachment && reminder?.attachment_path)
          await deleteReminderAttachment(saved.id);
      } catch (e) {
        uploadFailed = e as Error;
      }
      setUploadPercent(null);
      return { saved, uploadFailed };
    },
    onSuccess: ({ uploadFailed }) => {
      queryClient.invalidateQueries({ queryKey: remindersKey });
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      if (uploadFailed) {
        toast.warning(`یادآور ذخیره شد اما فایل آپلود نشد: ${uploadFailed.message}`);
      } else {
        toast.success(reminder ? "یادآور ویرایش شد." : "یادآور ثبت شد.");
      }
      onOpenChange(false);
    },
    onError: (e) => {
      setUploadPercent(null);
      showApiError(e as Error);
    },
  });

  function pickFile(f: File | undefined | null) {
    if (!f) return;
    if (!ACCEPT.split(",").includes(f.type)) {
      setErrors((e) => ({ ...e, file: "فقط عکس (JPG، PNG، WEBP) یا PDF قابل آپلود است." }));
      return;
    }
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setErrors((e) => ({ ...e, file: `حجم فایل نباید بیشتر از ${MAX_FILE_MB} مگابایت باشد.` }));
      return;
    }
    setErrors((e) => ({ ...e, file: undefined }));
    setFile(f);
  }

  function validate(): boolean {
    const next: Errors = {};
    if (!vehicleId) next.vehicle_id = "خودرو را انتخاب کنید.";
    if (title.trim().length < 2) next.title = "عنوان یادآور را وارد کنید.";
    if (type !== "mileage") {
      const raw = targetDate.trim();
      if (!raw) next.target_date = "تاریخ یادآور را وارد کنید.";
      else {
        const normalized = raw.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
        if (!/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(normalized))
          next.target_date = "فرمت تاریخ باید به صورت ۱۴۰۳/۰۸/۲۵ باشد.";
        else if (!parseJalaliToIso(normalized)) next.target_date = "تاریخ واردشده معتبر نیست.";
      }
    }
    if (
      type !== "date" &&
      (!targetMileage || !Number.isFinite(Number(targetMileage)) || Number(targetMileage) < 0)
    )
      next.target_mileage = "کیلومتر هدف را به درستی وارد کنید.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader className="text-start">
          <DialogTitle>{reminder ? "ویرایش یادآور" : "ثبت یادآور جدید"}</DialogTitle>
          <DialogDescription>
            برای تمدید بیمه، معاینه فنی، تعویض روغن یا سایر سرویس‌ها یادآور بسازید و عکس مدرک را
            ضمیمه کنید.
          </DialogDescription>
        </DialogHeader>

        {!reminder && (
          <div className="rounded-xl border bg-muted/40 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" />
              <span>انتخاب سریع یادآورهای متداول:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  className={
                    "h-8 gap-1.5 bg-background text-xs hover:border-primary hover:text-primary " +
                    (activePreset?.id === p.id ? "border-primary text-primary" : "")
                  }
                  onClick={() => applyPreset(p)}
                >
                  <p.icon className="size-3.5 text-primary" />
                  {p.title}
                </Button>
              ))}
            </div>
          </div>
        )}

        <form
          className="grid max-h-[60vh] gap-4 overflow-y-auto px-1 sm:grid-cols-2"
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
            <Label htmlFor="reminder-title">عنوان *</Label>
            <Input
              id="reminder-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً بیمه شخص ثالث، معاینه فنی، تعویض لنت یا روغن"
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label>شرط سررسید *</Label>
            <Select value={type} onValueChange={(v) => setType(v as ReminderType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REMINDER_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {showDate && (
            <div className={`grid gap-2 ${showMileage ? "" : "sm:col-span-2"}`}>
              <Label htmlFor="target-date">تاریخ سررسید (شمسی) *</Label>
              <DatePicker
                id="target-date"
                value={dateValue}
                onChange={(value) => {
                  const d = value as DateObject | null;
                  setTargetDate(d ? d.convert(persian, persian_fa).format("YYYY/MM/DD") : "");
                }}
                calendar={persian}
                locale={persian_fa}
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                containerClassName="w-full"
                inputClass="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right font-mono"
                placeholder="۱۴۰۳/۰۸/۲۵"
                portal
                zIndex={1000}
              />
              {errors.target_date && (
                <p className="text-xs text-destructive">{errors.target_date}</p>
              )}
            </div>
          )}

          {showMileage && (
            <div className={`grid gap-2 ${showDate ? "" : "sm:col-span-2"}`}>
              <Label htmlFor="target-mileage">کیلومتر سررسید *</Label>
              <Input
                id="target-mileage"
                inputMode="numeric"
                value={targetMileage}
                onChange={(e) =>
                  setTargetMileage(
                    e.target.value.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))),
                  )
                }
                placeholder="مثلاً 130000"
              />
              {errors.target_mileage && (
                <p className="text-xs text-destructive">{errors.target_mileage}</p>
              )}
            </div>
          )}

          {/* آپلود عکس بیمه‌نامه / کارت معاینه فنی / فاکتور */}
          <div className="grid gap-2 sm:col-span-2">
            <Label>
              {isDocument ? "عکس بیمه‌نامه / کارت معاینه فنی" : "پیوست (عکس فاکتور یا مدرک)"}
              <span className="ms-1 text-xs font-normal text-muted-foreground">(اختیاری)</span>
            </Label>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {file || existingAttachment ? (
              <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-2">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background">
                  {previewUrl ? (
                    <img src={previewUrl} alt="پیش‌نمایش" className="size-full object-cover" />
                  ) : existingAttachment && !file && !isPdfFile(existingAttachment) ? (
                    <img
                      src={fileUrl(existingAttachment)}
                      alt="مدرک"
                      className="size-full object-cover"
                    />
                  ) : (
                    <FileText className="size-7 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-medium">
                    {file ? file.name : "فایل ضمیمه‌شده"}
                  </p>
                  {existingAttachment && !file && (
                    <a
                      href={fileUrl(existingAttachment)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      مشاهده فایل
                    </a>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInput.current?.click()}
                >
                  تعویض
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="حذف فایل"
                  onClick={() => {
                    if (file) setFile(null);
                    else setRemoveAttachment(true);
                  }}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                className="group flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 px-4 py-5 text-center transition hover:border-primary hover:bg-primary/10"
              >
                <ImageUp className="size-6 text-primary transition group-hover:-translate-y-0.5" />
                <span className="text-sm font-medium">انتخاب یا رها کردن عکس / PDF</span>
                <span className="text-xs text-muted-foreground">
                  JPG، PNG، WEBP یا PDF — حداکثر {MAX_FILE_MB} مگابایت
                </span>
              </button>
            )}
            {errors.file && <p className="text-xs text-destructive">{errors.file}</p>}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="reminder-description">توضیحات</Label>
            <Textarea
              id="reminder-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="یادداشت تکمیلی (مثلاً نام شرکت بیمه‌گر، شماره بیمه‌نامه یا مرکز معاینه فنی)"
              rows={2}
            />
          </div>

          {uploadPercent !== null && (
            <div className="sm:col-span-2">
              <UploadProgressPanel kind={uploadKindFor(title)} percent={uploadPercent} />
            </div>
          )}

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="ml-2 size-4 animate-spin" />}
              {reminder ? "ذخیره تغییرات" : "ثبت یادآور"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
