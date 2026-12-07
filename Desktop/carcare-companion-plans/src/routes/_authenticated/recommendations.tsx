import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Sparkles, Wrench } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchVehicles, vehicleLabel, vehiclesKey } from "@/lib/api";

type RecommendationsSearchParams = {
  vehicleId?: string;
};

export const Route = createFileRoute("/_authenticated/recommendations")({
  validateSearch: (search: Record<string, unknown>): RecommendationsSearchParams => ({
    vehicleId: typeof search["vehicleId"] === "string" ? search["vehicleId"] : "",
  }),
  head: () => ({
    meta: [{ title: "پیشنهاد خرید قطعات مصرفی و یدکی | مراقب خودرو" }],
  }),
  component: RecommendationsPage,
});

type CategoryGroup =
  | "همه"
  | "روغن و فیلترها"
  | "ترمز و ایمنی"
  | "جلوبندی و تایر"
  | "خنک‌کاری و تهویه"
  | "برق و احتراق"
  | "انتقال قدرت و موتور"
  | "نگهداری و لوازم کاربردی";

interface ConsumableItem {
  title: string;
  queryTerm: string;
  description: string;
  group: CategoryGroup;
  extraParams?: Record<string, string>;
}

// لیست فوق‌العاده جامع قطعات مصرفی، یدکی و لوازم ضروری خودرو (۴۲ قلم کاربردی)
const CONSUMABLE_CATEGORIES: ConsumableItem[] = [
  // --- ۱. روغن و فیلترها ---
  {
    title: "روغن موتور",
    queryTerm: "روغن موتور",
    group: "روغن و فیلترها",
    description: "روغن موتور سنتتیک و نیمه‌سنتتیک با استانداردهای کیفی SN و SP",
    extraParams: {
      api_service_quality: "sn",
      stock_status: "new",
      available: "true",
      sort: "-supply",
    },
  },
  {
    title: "فیلتر روغن موتور",
    queryTerm: "فیلتر روغن",
    group: "روغن و فیلترها",
    description: "فیلتر فابریک و سرکان جهت پاکسازی ناخالصی‌های روغن موتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "فیلتر هوای موتور",
    queryTerm: "فیلتر هوا",
    group: "روغن و فیلترها",
    description: "فیلتر هوای استاندارد جهت بهینه‌سازی تنفس موتور و کاهش مصرف سوخت",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "فیلتر هوای کابین (کولر)",
    queryTerm: "فیلتر کابین",
    group: "روغن و فیلترها",
    description: "فیلتر تصفیه هوای ورودی اتاق خودرو، ضد بو و گرد و غبار",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "صافی و فیلتر بنزین",
    queryTerm: "صافی بنزین فیلتر سوخت",
    group: "روغن و فیلترها",
    description: "تصفیه ذرات معلق سوخت جهت مراقبت از پمپ بنزین و سوزن‌های انژکتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "روغن گیربکس (واسکازین)",
    queryTerm: "روغن گیربکس واسکازین",
    group: "روغن و فیلترها",
    description: "روغن دنده دستی و اتوماتیک (ATF/CVT) سازگار با گیربکس خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "روغن هیدرولیک فرمان",
    queryTerm: "روغن هیدرولیک فرمان",
    group: "روغن و فیلترها",
    description: "سیال پمپ هیدرولیک جهت نرمی و گردش بدون صدای غربیلک فرمان",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۲. ترمز و ایمنی ---
  {
    title: "لنت ترمز چرخ جلو",
    queryTerm: "لنت ترمز جلو",
    group: "ترمز و ایمنی",
    description: "لنت‌های ترمز سرامیکی و متالیک با قدرت توقف بالا بدون ایجاد صدا",
    extraParams: { stock_status: "new", available: "true", sort: "-supply" },
  },
  {
    title: "لنت ترمز چرخ عقب (کاسه‌ای/دیسکی)",
    queryTerm: "لنت ترمز عقب",
    group: "ترمز و ایمنی",
    description: "لنت‌های کاسه‌ای و دیسکی فابریک برای چرخ‌های عقب خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "دیسک ترمز چرخ‌ها",
    queryTerm: "دیسک ترمز چرخ",
    group: "ترمز و ایمنی",
    description: "دیسک‌های چرخ ضدتاب و خنک‌شونده برای توقف پایدار در شرایط سخت",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "روغن ترمز",
    queryTerm: "روغن ترمز",
    group: "ترمز و ایمنی",
    description: "روغن ترمزهای استاندارد DOT3 و DOT4 آبی و زرد با نقطه جوش بالا",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "سنسور ABS و کابل ترمز دستی",
    queryTerm: "سنسور ترمز سیم ترمز دستی",
    group: "ترمز و ایمنی",
    description: "قطعات مصرفی سیستم ضدقفل ترمز و مکانیزم پارک ایمن خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۳. جلوبندی، تعلیق و تایر ---
  {
    title: "لاستیک و تایر خودرو",
    queryTerm: "لاستیک خودرو تایر",
    group: "جلوبندی و تایر",
    description: "انواع تایرهای ۴ فصل ایرانی و خارجی در سایزهای فابریک و پهن",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "مجموعه قطعات جلوبندی و تعلیق",
    queryTerm: "سیستم تعلیق جلو بندی خودرو",
    group: "جلوبندی و تایر",
    description: "کیت کامل جلوبندی شامل سیبک، طبق، بوش‌ها و میل موج‌گیر",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "کمک‌فنر جلو و عقب",
    queryTerm: "کمک فنر",
    group: "جلوبندی و تایر",
    description: "کمک‌فنرهای گازی و روغنی جهت حذف ضربات و ارتعاشات دست‌اندازها",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "توپی و بلبرینگ چرخ",
    queryTerm: "بلبرینگ چرخ توپی چرخ",
    group: "جلوبندی و تایر",
    description: "بلبرینگ‌های استاندارد با دوام و مقاومت چرخشی بالا",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "گردگیر پلوس و جعبه فرمان",
    queryTerm: "گردگیر پلوس گردگیر جعبه فرمان",
    group: "جلوبندی و تایر",
    description: "محافظت از گریس مفاصل پلوس و ممانعت از ورود شن و گل به قطعات",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "سرپلوس و مشعلی پلوس",
    queryTerm: "سرپلوس خودرو",
    group: "جلوبندی و تایر",
    description: "مفاصل انتقال نیرو به چرخ‌ها برای حذف لرزش در شتاب‌گیری",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۴. برق، روشنایی و احتراق ---
  {
    title: "شمع موتور خودرو",
    queryTerm: "شمع خودرو",
    group: "برق و احتراق",
    description: "شمع‌های ایریدیوم، پلاتینیوم و سوزنی جهت کاهش مصرف و شتاب بالا",
    extraParams: { stock_status: "new", available: "true", sort: "-supply" },
  },
  {
    title: "وایر شمع و کوئل دوبل",
    queryTerm: "وایر شمع کوئل",
    group: "برق و احتراق",
    description: "تأمین‌کننده ولتاژ بالا برای شمع‌ها بدون افت توان و ریپ زدن موتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "باتری خودرو (اتمی / سیلد)",
    queryTerm: "باتری خودرو",
    group: "برق و احتراق",
    description: "باتری‌های باکیفیت اتمی با آمپراژ متناسب دینام و شرایط آب و هوایی",
    extraParams: { stock_status: "new", available: "true", sort: "-supply" },
  },
  {
    title: "لامپ چراغ جلو و هدلایت",
    queryTerm: "لامپ خودرو هدلایت",
    group: "برق و احتراق",
    description: "انواع لامپ‌های هالوژن، هدلایت و زنون پایه H1, H4, H7 با خط کات دقیق",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "لامپ مه‌شکن و چراغ‌های عقب",
    queryTerm: "لامپ چراغ خطر مه‌شکن خودرو",
    group: "برق و احتراق",
    description: "لامپ‌های ترمز، دنده‌عقب، راهنما و چراغ‌های پلاک خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "مجموعه فیوزها و رله‌های دوبل",
    queryTerm: "فیوز خودرو رله خودرو",
    group: "برق و احتراق",
    description: "مجموعه فیوزهای تیغه‌ای و رله‌های فن و استارت جهت ایمنی سیم‌کشی",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۵. خنک‌کاری و تهویه ---
  {
    title: "مایع ضدیخ و ضدجوش",
    queryTerm: "ضدیخ خودرو ضدجوش",
    group: "خنک‌کاری و تهویه",
    description: "مایع خنک‌کننده اتیلن گلیکول استاندارد محافظ رادیاتور و سرسیلندر",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "ترموستات و پوسته ترموستات",
    queryTerm: "ترموستات خودرو",
    group: "خنک‌کاری و تهویه",
    description: "تنظیم دمای بهینه کاری موتور در درجه‌های ۷۵ تا ۸۸ درجه سانتی‌گراد",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "واترپمپ (پمپ آب)",
    queryTerm: "واتر پمپ خودرو",
    group: "خنک‌کاری و تهویه",
    description: "گردش منظم جریان مایع خنک‌کننده بین موتور و رادیاتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "رادیاتور آب موتور",
    queryTerm: "رادیاتور آب خودرو",
    group: "خنک‌کاری و تهویه",
    description: "رادیاتورهای آلومینیومی چندلول فابریک جهت انتقال سریع حرارت موتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "شیلنگ‌های رادیاتور و بخاری",
    queryTerm: "شیلنگ رادیاتور شیلنگ بخاری خودرو",
    group: "خنک‌کاری و تهویه",
    description: "شیلنگ‌های تقویت‌شده چندلایه مقاوم به فشار و دمای بالای موتور",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "درب رادیاتور و مخزن انبساط",
    queryTerm: "درب رادیاتور درب منبع انبساط خودرو",
    group: "خنک‌کاری و تهویه",
    description: "شیر اطمینان تحت‌فشار و حیاتی برای جلوگیری از جوش آوردن خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۶. انتقال قدرت، تسمه‌ها و موتور ---
  {
    title: "تسمه تایم و کیت کامل",
    queryTerm: "تسمه تایم کیت تسمه تایم",
    group: "انتقال قدرت و موتور",
    description: "تسمه تایم اورجینال به همراه بلبرینگ سفت‌کن برای جلوگیری از برخورد سوپاپ‌ها",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "تسمه دینام و هرزگردها",
    queryTerm: "تسمه دینام هرزگرد",
    group: "انتقال قدرت و موتور",
    description: "تسمه محرک دینام، کولر و پمپ هیدرولیک با طول عمر بالا",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "کیت دیسک و صفحه کلاچ",
    queryTerm: "دیسک و صفحه کلاچ",
    group: "انتقال قدرت و موتور",
    description: "مجموعه صفحه کلاچ، دیسک و بلبرینگ کلاچ فابریک با کلاچ‌گیری نرم",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "دسته‌موتور و دسته‌گیربکس",
    queryTerm: "دسته موتور خودرو",
    group: "انتقال قدرت و موتور",
    description: "مهار لرزش‌ها و تکان‌های موتور در هنگام نیم‌کلاچ و تعویض دنده",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "واشر سرسیلندر و واشر درب سوپاپ",
    queryTerm: "واشر سرسیلندر واشر درب سوپاپ",
    group: "انتقال قدرت و موتور",
    description: "آب‌بندی دقیق محفظه احتراق و مسیرهای روغن و مایع خنک‌کننده",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "پمپ بنزین (مغزی پمپ سوخت)",
    queryTerm: "مغزی پمپ بنزین خودرو",
    group: "انتقال قدرت و موتور",
    description: "تأمین فشار پیوسته و یکنواخت بنزین در ریل سوخت خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },

  // --- ۷. نگهداری، شیشه‌ها و لوازم کاربردی ---
  {
    title: "تیغه برف‌پاک‌کن جلو",
    queryTerm: "تیغه برف پاک کن",
    group: "نگهداری و لوازم کاربردی",
    description: "تیغه‌های ژله‌ای، فابریک و هیبریدی برای تمیزی بدون خط روی شیشه جلو",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "تیغه برف‌پاک‌کن شیشه عقب",
    queryTerm: "تیغه برف پاک کن عقب",
    group: "نگهداری و لوازم کاربردی",
    description: "تیغه برف‌پاک‌کن فابریک مخصوص خودروهای هاچ‌بک و شاسی‌بلند",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "مایع شیشه‌شور زمستانه و تابستانه",
    queryTerm: "مایع شیشه شور خودرو",
    group: "نگهداری و لوازم کاربردی",
    description: "مایع شیشه‌شور ضد انجماد، بدون رسوب با خاصیت چربی‌زدایی بالا",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "جک بالابر و آچار چرخ خودرو",
    queryTerm: "جک خودرو آچار چرخ",
    group: "نگهداری و لوازم کاربردی",
    description: "ابزارهای ضروری تعویض چرخ و زاپاس در مواقع پنچری جاده‌ای",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "کابل باتری‌به‌باتری استاندارد",
    queryTerm: "کابل باتری به باتری خودرو",
    group: "نگهداری و لوازم کاربردی",
    description: "کابل‌های سیمی ضخیم مسی با گیره‌های عایق ضدجرقه برای امداد باتری",
    extraParams: { stock_status: "new", available: "true" },
  },
  {
    title: "کپسول آتش‌نشانی خودرو",
    queryTerm: "کپسول آتش نشانی خودرو",
    group: "نگهداری و لوازم کاربردی",
    description: "کپسول پودری و گازی کوچک استاندارد برای ایمنی حریق داخل خودرو",
    extraParams: { stock_status: "new", available: "true" },
  },
];

const FILTER_TABS: CategoryGroup[] = [
  "همه",
  "روغن و فیلترها",
  "ترمز و ایمنی",
  "جلوبندی و تایر",
  "خنک‌کاری و تهویه",
  "برق و احتراق",
  "انتقال قدرت و موتور",
  "نگهداری و لوازم کاربردی",
];

// ساخت لینک دقیق و بهینه‌سازی‌شده برای موتور جستجوی ترب
function buildTorobUrl(
  partQuery: string,
  brand: string,
  model: string,
  year?: number | null,
  extraParams?: Record<string, string>,
): string {
  const yearPart = year ? ` مدل ${year}` : "";
  const query = `${partQuery} ${brand} ${model}${yearPart}`.trim();

  const params = new URLSearchParams({
    query,
    _search_landing: "header",
    ...extraParams,
  });

  return `https://torob.com/search/?${params.toString().replace(/\+/g, "%20")}`;
}

function RecommendationsPage() {
  const search = Route.useSearch();
  const vehicleId = search.vehicleId ?? "";
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<CategoryGroup>("همه");

  const vehiclesQuery = useQuery({
    queryKey: vehiclesKey,
    queryFn: fetchVehicles,
  });

  const vehicles = vehiclesQuery.data ?? [];
  const firstVehicle = vehicles[0];
  const selectedVehicle =
    (vehicleId ? vehicles.find((v) => v.id === vehicleId) : undefined) ?? firstVehicle;
  const selectedId = selectedVehicle?.id ?? "";

  const displayedCategories =
    activeTab === "همه"
      ? CONSUMABLE_CATEGORIES
      : CONSUMABLE_CATEGORIES.filter((item) => item.group === activeTab);

  return (
    <AppShell
      title="پیشنهاد خرید قطعات مصرفی و یدکی"
      description="استعلام سریع و مقایسه قیمت بیش از ۴۰ قلم قطعه و لوازم مصرفی خودرو از فروشندگان ترب"
    >
      {vehiclesQuery.isLoading ? (
        <LoadingState />
      ) : vehiclesQuery.error ? (
        <ErrorState
          message={(vehiclesQuery.error as Error).message}
          onRetry={() => void vehiclesQuery.refetch()}
        />
      ) : !selectedVehicle ? (
        <EmptyState
          title="خودرویی ثبت نشده است"
          description="ابتدا خودرو را اضافه کنید."
          action={<Link to="/vehicles">افزودن خودرو</Link>}
        />
      ) : (
        <div className="space-y-6">
          {/* بخش انتخاب خودرو */}
          <div className="flex flex-col gap-2 sm:max-w-xs">
            <label className="text-sm font-medium text-foreground">خودروی انتخابی</label>
            <Select
              value={selectedId}
              onValueChange={(id) =>
                void navigate({
                  to: "/recommendations",
                  search: { vehicleId: id },
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="انتخاب خودرو" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    {vehicleLabel(vehicle)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* سربرگ اطلاعات خودرو */}
          <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Sparkles className="size-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">
                  قطعات مصرفی و یدکی ویژه {selectedVehicle.brand} {selectedVehicle.model}{" "}
                  {selectedVehicle.year ? `(مدل ${selectedVehicle.year})` : ""}
                </h2>
                <p className="text-xs text-muted-foreground">
                  شامل {CONSUMABLE_CATEGORIES.length} قلم کالای مصرفی و لوازم ضروری، با لینک مستقیم
                  به معتبرترین فروشندگان ترب
                </p>
              </div>
            </div>
          </div>

          {/* تب‌های دسته‌بندی موضوعی قطعات */}
          <div className="flex flex-wrap gap-1.5 border-b pb-3">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                }`}
              >
                {tab}
                {tab === "همه"
                  ? ` (${CONSUMABLE_CATEGORIES.length})`
                  : ` (${CONSUMABLE_CATEGORIES.filter((i) => i.group === tab).length})`}
              </button>
            ))}
          </div>

          {/* گرید نمایش قطعات مصرفی با لینک‌های مستقیم به ترب */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedCategories.map((item) => {
              const torobUrl = buildTorobUrl(
                item.queryTerm,
                selectedVehicle.brand,
                selectedVehicle.model,
                selectedVehicle.year,
                item.extraParams,
              );

              return (
                <a
                  key={item.title}
                  href={torobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block h-full focus:outline-none"
                >
                  <Card className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                    <CardContent className="flex h-full flex-col justify-between p-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold group-hover:text-primary">
                            <Wrench className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                            {item.title}
                          </span>
                          <ExternalLink className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-[-2px] group-hover:text-primary" />
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs">
                        <span className="rounded bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                          {item.group}
                        </span>
                        <span className="font-medium text-primary">مشاهده قیمت در ترب ←</span>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            * لینک‌ها به صورت هوشمند بر اساس مدل، برند و سال ساخت خودروی انتخابی شما شخصی‌سازی
            شده‌اند. پیش از ثبت سفارش در ترب، شماره فنی یا مشخصات کالا را با دفترچه راهنما یا قطعه
            فابریک تطبیق دهید.
          </p>
        </div>
      )}
    </AppShell>
  );
}
