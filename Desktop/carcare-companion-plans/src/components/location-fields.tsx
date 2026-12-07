import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CloudSun, Loader2, LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { citiesKey, fetchCities, type LocationInput } from "@/lib/api";

// اگر API در دسترس نبود
const FALLBACK_CITIES = [
  "تهران", "کرج", "مشهد", "اصفهان", "شیراز", "تبریز", "اهواز", "قم", "کرمانشاه", "ارومیه", "رشت",
  "زاهدان", "همدان", "کرمان", "یزد", "اردبیل", "بندرعباس", "اراک", "زنجان", "قزوین", "سنندج",
  "خرم‌آباد", "گرگان", "ساری", "بوشهر", "بیرجند", "ایلام", "شهرکرد", "یاسوج", "سمنان", "بجنورد",
];

/** پیام توضیحی: چرا محل سکونت را می‌خواهیم */
export function LocationNotice() {
  return (
    <div className="flex gap-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 text-xs leading-6 text-muted-foreground">
      <CloudSun className="mt-0.5 size-5 shrink-0 text-sky-500" />
      <p>
        <strong className="text-foreground">شهر و محل حدودی سکونت برای اعلان‌ها لازم است:</strong> اگر
        هوای هفته آینده بارانی نباشد، پیامک «وقت خوبی برای کارواش» می‌گیرید و نزدیک موعد معاینه فنی،
        نزدیک‌ترین مراکز را با لینک مسیریاب نشان برایتان می‌فرستیم. آدرس دقیق لازم نیست.
      </p>
    </div>
  );
}

export function LocationFields({
  value,
  onChange,
  required = false,
}: {
  value: LocationInput;
  onChange: (v: LocationInput) => void;
  required?: boolean;
}) {
  const cities = useQuery({ queryKey: citiesKey, queryFn: fetchCities, staleTime: Infinity });
  const list = cities.data?.length ? cities.data : FALLBACK_CITIES;
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const hasPoint = value.lat != null && value.lng != null;

  function locate() {
    if (!("geolocation" in navigator)) {
      setGeoError("مرورگر شما موقعیت‌یابی را پشتیبانی نمی‌کند.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        // فقط موقعیت حدودی (سه رقم اعشار ≈ ۱۰۰ متر) ذخیره می‌شود
        onChange({
          ...value,
          lat: Math.round(pos.coords.latitude * 1000) / 1000,
          lng: Math.round(pos.coords.longitude * 1000) / 1000,
        });
      },
      () => {
        setLocating(false);
        setGeoError("دسترسی به موقعیت داده نشد؛ مشکلی نیست، شهر و محله کافی است.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label>
          شهر محل سکونت {required && <span className="text-destructive">*</span>}
        </Label>
        <Select value={value.city ?? ""} onValueChange={(city) => onChange({ ...value, city, lat: null, lng: null })}>
          <SelectTrigger>
            <SelectValue placeholder="انتخاب شهر" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {list.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="area">محله یا منطقه (حدودی)</Label>
        <Input
          id="area"
          value={value.area ?? ""}
          onChange={(e) => onChange({ ...value, area: e.target.value })}
          placeholder="مثلاً سعادت‌آباد یا منطقه ۵"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <Button type="button" variant="outline" size="sm" onClick={locate} disabled={locating}>
          {locating ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          استفاده از موقعیت فعلی (دقیق‌تر)
        </Button>
        {hasPoint ? (
          <span className="flex items-center gap-1 text-xs text-emerald-600">
            <CheckCircle2 className="size-4" /> موقعیت حدودی ثبت شد
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5" /> اختیاری؛ بدون آن مرکز شهر در نظر گرفته می‌شود.
          </span>
        )}
        {geoError && <span className="w-full text-xs text-amber-600">{geoError}</span>}
      </div>
    </div>
  );
}
