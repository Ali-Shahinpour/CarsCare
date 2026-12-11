import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ExternalLink,
  ImagePlus,
  AtSign,
  Link2,
  Loader2,
  Package,
  Pencil,
  Plus,
  Store,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createProduct,
  deleteProduct,
  deleteShop,
  fetchSeller,
  saveShop,
  sellerKey,
  shopKey,
  updateProduct,
  uploadProductImage,
  type ShopCategories,
  type ShopInput,
  type ShopProduct,
} from "@/lib/api";
import { formatCost } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/seller")({
  head: () => ({ meta: [{ title: "فروشگاه من | مراقب خودرو" }] }),
  component: SellerPage,
});

const EMPTY_SHOP: ShopInput = {
  shop_name: "",
  category: "parts",
  description: "",
  website_url: "",
  instagram: "",
  phone: "",
  city: "",
};

function SellerPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: sellerKey, queryFn: fetchSeller });
  const [form, setForm] = useState<ShopInput>(EMPTY_SHOP);
  const [editingShop, setEditingShop] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ShopProduct | null>(null);

  const shop = q.data?.shop ?? null;
  const categories = q.data?.categories ?? {};

  useEffect(() => {
    if (shop) {
      setForm({
        shop_name: shop.shop_name,
        category: shop.category,
        description: shop.description ?? "",
        website_url: shop.website_url ?? "",
        instagram: shop.instagram ?? "",
        phone: shop.phone ?? "",
        city: shop.city ?? "",
      });
    }
  }, [shop]);

  const saveMut = useMutation({
    mutationFn: () => saveShop(form),
    onSuccess: (data) => {
      qc.setQueryData(sellerKey, data);
      qc.invalidateQueries({ queryKey: shopKey });
      setEditingShop(false);
      toast.success(shop ? "اطلاعات فروشگاه ذخیره شد." : "فروشگاه شما ساخته شد.");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const removeShopMut = useMutation({
    mutationFn: deleteShop,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sellerKey });
      qc.invalidateQueries({ queryKey: shopKey });
      setForm(EMPTY_SHOP);
      toast.success("فروشگاه حذف شد.");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const deleteProductMut = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sellerKey });
      qc.invalidateQueries({ queryKey: shopKey });
      toast.success("محصول حذف شد.");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const showForm = !shop || editingShop;

  return (
    <AppShell
      title="فروشگاه من"
      description="فروشگاه یا محصولاتتان را در فروشگاه مراقب خودرو نمایش دهید."
      actions={
        shop ? (
          <Button asChild variant="outline">
            <Link to="/shop">
              <Store className="size-4" /> مشاهده فروشگاه
            </Link>
          </Button>
        ) : undefined
      }
    >
      {q.isLoading ? (
        <LoadingState />
      ) : q.error ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : (
        <div className="grid gap-6">
          {showForm ? (
            <Card>
              <CardHeader>
                <CardTitle>{shop ? "ویرایش فروشگاه" : "فروشنده هستم"}</CardTitle>
                {!shop && (
                  <p className="text-sm leading-7 text-muted-foreground">
                    لینک سایت یا پیج فروشگاهتان را ثبت کنید، یا بعد از ساخت فروشگاه محصولات را تک‌تک اضافه کنید.
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-4 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveMut.mutate();
                  }}
                >
                  <Field label="نام فروشگاه *">
                    <Input
                      value={form.shop_name}
                      onChange={(e) => setForm({ ...form, shop_name: e.target.value })}
                      placeholder="مثلاً لوازم یدکی پارس"
                      required
                    />
                  </Field>
                  <Field label="دسته">
                    <CategorySelect
                      categories={categories}
                      value={form.category}
                      onChange={(category) => setForm({ ...form, category })}
                    />
                  </Field>
                  <Field label="لینک سایت یا پیج فروشگاه">
                    <Input
                      dir="ltr"
                      value={form.website_url ?? ""}
                      onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </Field>
                  <Field label="آیدی اینستاگرام">
                    <Input
                      dir="ltr"
                      value={form.instagram ?? ""}
                      onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                      placeholder="@myshop"
                    />
                  </Field>
                  <Field label="شماره تماس">
                    <Input
                      dir="ltr"
                      inputMode="tel"
                      value={form.phone ?? ""}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="09123456789"
                    />
                  </Field>
                  <Field label="شهر">
                    <Input
                      value={form.city ?? ""}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="تهران"
                    />
                  </Field>
                  <div className="grid gap-2 sm:col-span-2">
                    <Label>معرفی کوتاه</Label>
                    <Textarea
                      rows={2}
                      maxLength={400}
                      value={form.description ?? ""}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="چه چیزی می‌فروشید؟ (حداکثر ۴۰۰ کاراکتر)"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Button type="submit" disabled={saveMut.isPending}>
                      {saveMut.isPending && <Loader2 className="size-4 animate-spin" />}
                      {shop ? "ذخیره" : "ساخت فروشگاه"}
                    </Button>
                    {shop && (
                      <Button type="button" variant="outline" onClick={() => setEditingShop(false)}>
                        انصراف
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            shop && (
              <Card className="overflow-hidden">
                <CardContent className="flex flex-wrap items-start gap-4 p-5">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Store className="size-7" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold">{shop.shop_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {categories[shop.category] ?? "سایر"}
                      {shop.city ? ` · ${shop.city}` : ""}
                    </p>
                    {shop.description && <p className="mt-2 text-sm leading-7">{shop.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {shop.website_url && (
                        <Button asChild size="sm" variant="outline">
                          <a href={shop.website_url} target="_blank" rel="noreferrer">
                            <Link2 className="size-4" /> سایت / پیج
                          </a>
                        </Button>
                      )}
                      {shop.instagram && (
                        <Button asChild size="sm" variant="outline">
                          <a href={`https://instagram.com/${shop.instagram}`} target="_blank" rel="noreferrer">
                            <AtSign className="size-4" /> {shop.instagram}
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditingShop(true)}>
                      <Pencil className="size-4" /> ویرایش
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={removeShopMut.isPending}
                      onClick={() => removeShopMut.mutate()}
                    >
                      <Trash2 className="size-4" /> حذف فروشگاه
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          )}

          {shop && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>محصولات ({q.data?.products.length ?? 0})</CardTitle>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductOpen(true);
                  }}
                >
                  <Plus className="size-4" /> افزودن محصول
                </Button>
              </CardHeader>
              <CardContent>
                {q.data?.products.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {q.data.products.map((p) => (
                      <div key={p.id} className="overflow-hidden rounded-2xl border bg-card">
                        <div className="flex aspect-[4/3] items-center justify-center bg-muted">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.title} className="size-full object-cover" loading="lazy" />
                          ) : (
                            <Package className="size-10 text-muted-foreground" />
                          )}
                        </div>
                        <div className="grid gap-1 p-3">
                          <p className="line-clamp-2 font-semibold">{p.title}</p>
                          <p className="text-sm text-primary">{p.price ? formatCost(p.price) : "قیمت در سایت فروشنده"}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Button asChild size="sm" variant="outline" className="h-8">
                              <a href={p.url} target="_blank" rel="noreferrer">
                                <ExternalLink className="size-3.5" /> لینک
                              </a>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8"
                              onClick={() => {
                                setEditingProduct(p);
                                setProductOpen(true);
                              }}
                            >
                              <Pencil className="size-3.5" /> ویرایش
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-destructive"
                              disabled={deleteProductMut.isPending}
                              onClick={() => deleteProductMut.mutate(p.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    هنوز محصولی ثبت نکرده‌اید. لینک هر محصول را از سایت یا پیج خود کپی و اضافه کنید.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <ProductDialog
        open={productOpen}
        onOpenChange={setProductOpen}
        product={editingProduct}
        categories={categories}
        defaultCategory={shop?.category ?? "other"}
      />
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function CategorySelect({
  categories,
  value,
  onChange,
}: {
  categories: ShopCategories;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder="انتخاب دسته" />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(categories).map(([k, v]) => (
          <SelectItem key={k} value={k}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ProductDialog({
  open,
  onOpenChange,
  product,
  categories,
  defaultCategory,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: ShopProduct | null;
  categories: ShopCategories;
  defaultCategory: string;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState(defaultCategory);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(product?.title ?? "");
    setUrl(product?.url ?? "");
    setPrice(product?.price ? String(product.price) : "");
    setCategory(product?.category ?? defaultCategory);
    setFile(null);
  }, [open, product, defaultCategory]);

  const mut = useMutation({
    mutationFn: async () => {
      const input = { title, url, price: price || null, category };
      const saved = product ? await updateProduct(product.id, input) : await createProduct(input);
      if (file) {
        try {
          await uploadProductImage(saved.id, file);
        } catch (e) {
          toast.warning(`محصول ذخیره شد اما تصویر آپلود نشد: ${(e as Error).message}`);
        }
      }
      return saved;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sellerKey });
      qc.invalidateQueries({ queryKey: shopKey });
      toast.success(product ? "محصول ویرایش شد." : "محصول اضافه شد.");
      onOpenChange(false);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle>{product ? "ویرایش محصول" : "افزودن محصول"}</DialogTitle>
          <DialogDescription>خریدار با کلیک روی محصول به همین لینک می‌رود.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate();
          }}
        >
          <Field label="نام محصول *">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً روغن موتور ۵W-30 چهار لیتری" required />
          </Field>
          <Field label="لینک محصول *">
            <Input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="قیمت (تومان)">
              <Input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="اختیاری" />
            </Field>
            <Field label="دسته">
              <CategorySelect categories={categories} value={category} onChange={setCategory} />
            </Field>
          </div>
          <div className="grid gap-2">
            <Label>تصویر (اختیاری)</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" /> {file ? file.name : product?.image_url ? "تعویض تصویر" : "انتخاب تصویر"}
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={mut.isPending}>
              {mut.isPending && <Loader2 className="size-4 animate-spin" />}
              {product ? "ذخیره" : "افزودن"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
