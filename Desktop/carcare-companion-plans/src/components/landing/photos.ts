/**
 * عکس‌های باکیفیت صفحه اصلی از Unsplash (رایگان، تحت Unsplash License).
 * طبق راهنمای Unsplash مستقیم از CDN خودش (images.unsplash.com) لود می‌شوند و
 * اندازه/برش با پارامترهای imgix تعیین می‌شود. اگر CDN در دسترس نباشد،
 * عکس محلی قبلی (fallback) نمایش داده می‌شود.
 *
 * منابع:
 *  - hero:      https://unsplash.com/photos/white-bmw-m-3-coupe-parked-on-gray-asphalt-road-during-daytime-2QTRR443aE8 (Martin Katler)
 *  - insurance: https://unsplash.com/photos/white-bmw-car-parked-on-FZmeqj4H-ZM (Sebastian Huxley)
 *  - dashboard: https://unsplash.com/photos/the-dashboard-of-a-car-with-a-speedometer--kdeKB8UdAA (Calvin Kinateder)
 *  - cta:       https://unsplash.com/photos/car-on-road-during-sunset-vnOgxBGQEGs (Jeff Vanderspank)
 */

type Photo = { id: string; fallback: string; credit: string };

const BASE = "https://images.unsplash.com/";

export const PHOTOS = {
  hero: { id: "photo-1611953070766-43ad231bb00f", fallback: "/images/mercedes-sunset.jpg", credit: "Martin Katler / Unsplash" },
  insurance: { id: "photo-1554666869-04dafcdc7a48", fallback: "/images/mercedes-white-sunset.jpg", credit: "Sebastian Huxley / Unsplash" },
  dashboard: { id: "photo-1634053686356-62de9a537f14", fallback: "/images/dashboard-gauges.jpg", credit: "Calvin Kinateder / Unsplash" },
  cta: { id: "photo-1600112218627-1a108bf83e1a", fallback: "/images/mercedes-white-sunset.jpg", credit: "Jeff Vanderspank / Unsplash" },
} satisfies Record<string, Photo>;

/** آدرس عکس با عرض مشخص؛ اگر ارتفاع داده شود برش (crop) هوشمند انجام می‌شود */
export function photoUrl(p: Photo, w: number, h?: number) {
  const params = new URLSearchParams({ auto: "format", fit: "crop", q: "80", w: String(w) });
  if (h) {
    params.set("h", String(h));
    params.set("crop", "entropy");
  }
  return `${BASE}${p.id}?${params.toString()}`;
}

/** srcSet برای چند عرض رایج (با نسبت ثابت در صورت داده شدن ratio = h/w) */
export function photoSrcSet(p: Photo, widths: number[], ratio?: number) {
  return widths.map((w) => `${photoUrl(p, w, ratio ? Math.round(w * ratio) : undefined)} ${w}w`).join(", ");
}

/** پس‌زمینه CSS با fallback محلی زیر لایه اصلی */
export function photoBackground(p: Photo, w: number) {
  return `url('${photoUrl(p, w)}'), url('${p.fallback}')`;
}

/** هندلر onError برای <img>: در صورت خطا به عکس محلی برمی‌گردد */
export function fallbackOnError(p: Photo) {
  return (e: { currentTarget: HTMLImageElement }) => {
    const img = e.currentTarget;
    if (img.dataset.fallback) return;
    img.dataset.fallback = "1";
    img.removeAttribute("srcset");
    img.src = p.fallback;
  };
}
