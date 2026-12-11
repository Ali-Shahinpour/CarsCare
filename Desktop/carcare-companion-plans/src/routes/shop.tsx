import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AtSign, Car, ExternalLink, Link2, MapPin, Package, Phone, Search, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CarLoader } from "@/components/upload-animations";
import { fetchShop, shopKey, type Shop, type ShopProduct } from "@/lib/api";
import { formatCost, toPersianDigits } from "@/lib/format";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "فروشگاه لوازم و خدمات خودرو | مراقب خودرو" },
      { name: "description", content: "قطعات، روغن، لاستیک، لوازم جانبی و خدمات خودرو از فروشندگان مراقب خودرو." },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { session } = useAuth();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const listing = useQuery({
    queryKey: [...shopKey, search, category ?? ""],
    queryFn: () => fetchShop({ q: search, category }),
    staleTime: 60_000,
  });
  const cats = listing.data?.categories ?? {};

  return (
    <div className="dark cc-graphite min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#1f2a44]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-white">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-yellow-300 shadow-[0_0_20px_rgba(59,130,246,0.5)]">
              <Car className="size-5" />
            </span>
            مراقب خودرو
          </Link>
          <span className="text-sm text-slate-300">/ فروشگاه</span>
          <div className="ms-auto flex gap-2">
            <Button asChild size="sm" className="rounded-xl bg-yellow-400 text-slate-900 hover:bg-yellow-300">
              <Link to={session ? "/seller" : "/register"}>
                <Store className="size-4" /> {session ? "فروشگاه من" : "فروشنده شوید"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-black text-white md:text-4xl">
          فروشگاه <span className="text-yellow-300">مراقب خودرو</span>
        </h1>
        <p className="mt-2 text-sm text-slate-300">قطعات، روغن، لوازم جانبی و خدمات؛ مستقیم از فروشنده.</p>

        <form
          className="mt-6 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجوی محصول یا فروشگاه"
              className="h-11 rounded-xl border-white/15 bg-white/5 pr-9 text-white"
            />
          </div>
          <Button type="submit" className="h-11 rounded-xl px-6">
            جستجو
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          <Chip active={!category} onClick={() => setCategory(undefined)}>
            همه
          </Chip>
          {Object.entries(cats).map(([k, v]) => (
            <Chip key={k} active={category === k} onClick={() => setCategory(k)}>
              {v}
            </Chip>
          ))}
        </div>

        {listing.isLoading ? (
          <div className="flex justify-center py-20 text-slate-300">
            <CarLoader />
          </div>
        ) : listing.error ? (
          <p className="py-20 text-center text-rose-300">{(listing.error as Error).message}</p>
        ) : (
          <>
            {!!listing.data?.products.length && (
              <section className="mt-10">
                <h2 className="mb-4 text-xl font-bold text-white">محصولات</h2>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                  {listing.data.products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {!!listing.data?.shops.length && (
              <section className="mt-12">
                <h2 className="mb-4 text-xl font-bold text-white">فروشگاه‌ها</h2>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {listing.data.shops.map((s) => (
                    <ShopCard key={s.id} shop={s} category={cats[s.category]} />
                  ))}
                </div>
              </section>
            )}

            {!listing.data?.products.length && !listing.data?.shops.length && (
              <div className="mt-16 flex flex-col items-center gap-4 text-center">
                <Store className="size-12 text-yellow-300" />
                <p className="text-slate-300">{search || category ? "نتیجه‌ای پیدا نشد." : "هنوز فروشنده‌ای ثبت نشده است."}</p>
                <Button asChild className="rounded-xl bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                  <Link to={session ? "/seller" : "/register"}>اولین فروشنده باشید</Link>
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-xs transition",
        active
          ? "border-yellow-400 bg-yellow-400 font-semibold text-slate-900"
          : "border-white/15 bg-white/5 text-slate-200 hover:border-blue-400",
      )}
    >
      {children}
    </button>
  );
}

function ProductCard({ product: p }: { product: ShopProduct }) {
  return (
    <a
      href={p.url}
      target="_blank"
      rel="nofollow noopener noreferrer sponsored"
      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] transition hover:-translate-y-1 hover:border-blue-400/60 hover:shadow-[0_20px_40px_-20px_rgba(59,130,246,0.6)]"
    >
      <div className="flex aspect-square items-center justify-center bg-white/[0.04]">
        {p.image_url ? (
          <img src={p.image_url} alt={p.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <Package className="size-10 text-slate-400" />
        )}
      </div>
      <div className="grid gap-1 p-3">
        <p className="line-clamp-2 text-sm font-semibold text-white">{p.title}</p>
        <p className="text-xs text-slate-400">
          {p.shop_name}
          {p.city ? ` · ${p.city}` : ""}
        </p>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-sm font-bold text-yellow-300">{p.price ? formatCost(p.price) : "مشاهده قیمت"}</span>
          <ExternalLink className="size-4 text-blue-300" />
        </div>
      </div>
    </a>
  );
}

function ShopCard({ shop: s, category }: { shop: Shop; category?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
          <Store className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-bold text-white">{s.shop_name}</p>
          <p className="flex items-center gap-1 text-xs text-slate-400">
            {category}
            {s.city && (
              <>
                <MapPin className="ms-1 size-3" /> {s.city}
              </>
            )}
            {s.product_count > 0 && <> · {toPersianDigits(s.product_count)} محصول</>}
          </p>
        </div>
      </div>
      {s.description && <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-300">{s.description}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {s.website_url && (
          <Button asChild size="sm" className="h-8 rounded-lg">
            <a href={s.website_url} target="_blank" rel="nofollow noopener noreferrer sponsored">
              <Link2 className="size-3.5" /> سایت / پیج
            </a>
          </Button>
        )}
        {s.instagram && (
          <Button asChild size="sm" variant="outline" className="h-8 rounded-lg border-white/15 bg-transparent text-white">
            <a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="nofollow noopener noreferrer">
              <AtSign className="size-3.5" /> {s.instagram}
            </a>
          </Button>
        )}
        {s.phone && (
          <Button asChild size="sm" variant="outline" className="h-8 rounded-lg border-white/15 bg-transparent text-white">
            <a href={`tel:${s.phone}`}>
              <Phone className="size-3.5" /> {toPersianDigits(s.phone)}
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
