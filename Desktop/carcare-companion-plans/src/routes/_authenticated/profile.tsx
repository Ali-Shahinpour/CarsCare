import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut, Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  fetchProfile,
  updateProfile,
  uploadAvatar,
  fileUrl,
  removeAvatar,
  profileKey,
  changePassword,
  logout,
  type LocationInput,
} from "@/lib/api";
import { LocationFields, LocationNotice } from "@/components/location-fields";
import { notifyAuthChanged } from "@/hooks/use-auth";
import { formatJalali } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
  head: () => ({
    meta: [{ title: "پروفایل کاربری | مراقب خودرو" }],
  }),
});

function ProfilePage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const profileQuery = useQuery({
    queryKey: profileKey,
    queryFn: fetchProfile,
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [location, setLocation] = useState<LocationInput>({ city: null, area: "", lat: null, lng: null });
  const [marketing, setMarketing] = useState(true);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (profileQuery.data) {
      setFullName(profileQuery.data.full_name ?? "");
      setPhone(profileQuery.data.phone ?? "");
      const d = profileQuery.data;
      setLocation({
        city: d.city ?? null,
        area: d.area ?? "",
        lat: d.lat != null ? Number(d.lat) : null,
        lng: d.lng != null ? Number(d.lng) : null,
      });
      setMarketing(d.marketing_sms == null ? true : Boolean(Number(d.marketing_sms)));
    }
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateProfile({
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
        city: location.city,
        area: location.area?.trim() || null,
        lat: location.lat ?? null,
        lng: location.lng ?? null,
        marketing_sms: marketing,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKey });
      notifyAuthChanged();
      toast.success("اطلاعات پروفایل ذخیره شد.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => uploadAvatar(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKey });
      notifyAuthChanged();
      toast.success("تصویر پروفایل به‌روزرسانی شد.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const removeAvatarMutation = useMutation({
    mutationFn: removeAvatar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKey });
      notifyAuthChanged();
      toast.success("تصویر پروفایل حذف شد.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const passwordMutation = useMutation({
    mutationFn: () => changePassword(password),
    onSuccess: () => {
      setPassword("");
      setConfirm("");
      setPasswordError(null);
      toast.success("رمز عبور با موفقیت تغییر کرد.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSignOut = async () => {
    try {
      queryClient.cancelQueries();
      queryClient.clear();
      await logout();
      notifyAuthChanged();
      navigate({ to: "/login" });
    } catch {
      navigate({ to: "/login" });
    }
  };

  if (profileQuery.isLoading) return <LoadingState label="در حال بارگذاری پروفایل..." />;
  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ErrorState message="خطا در دریافت اطلاعات پروفایل." onRetry={() => profileQuery.refetch()} />
    );
  }

  const profile = profileQuery.data;

  return (
    <AppShell title="پروفایل کاربری" description="اطلاعات حساب خود را مدیریت کنید">
      <div className="grid gap-6 max-w-4xl mx-auto">
        {/* اطلاعات حساب و تصویر پروفایل */}
        <Card>
          <CardHeader>
            <CardTitle>اطلاعات حساب و تصویر پروفایل</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20 border">
                <AvatarImage
                  src={fileUrl(profile.avatar_path)}
                />
                <AvatarFallback className="text-xl font-bold">
                  {profile.full_name ? profile.full_name.charAt(0) : "کاربر"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    id="avatar-upload"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadAvatarMutation.mutate(file);
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={uploadAvatarMutation.isPending}
                    onClick={() => document.getElementById("avatar-upload")?.click()}
                  >
                    {uploadAvatarMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin ml-2" />
                    ) : (
                      <Camera className="w-4 h-4 ml-2" />
                    )}
                    تغییر تصویر
                  </Button>
                  {profile.avatar_path && (
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={removeAvatarMutation.isPending}
                      onClick={() => removeAvatarMutation.mutate()}
                    >
                      {removeAvatarMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin ml-2" />
                      ) : (
                        <Trash2 className="w-4 h-4 ml-2" />
                      )}
                      حذف
                    </Button>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  فرمت‌های مجاز: JPG, PNG, WebP (حداکثر ۲ مگابایت)
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>ایمیل</Label>
                <Input value={profile.email} disabled />
                <span className="text-xs text-muted-foreground">ایمیل حساب قابل تغییر نیست.</span>
              </div>
              <div className="space-y-2">
                <Label htmlFor="full_name">نام و نام خانوادگی</Label>
                <Input
                  id="full_name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">شماره موبایل</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  inputMode="tel"
                />
              </div>
              <div className="space-y-2">
                <Label>تاریخ عضویت</Label>
                <Input value={formatJalali(profile.created_at)} disabled />
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border bg-muted/30 p-4">
              <LocationNotice />
              <LocationFields value={location} onChange={setLocation} />
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                />
                پیامک‌های اطلاع‌رسانی (پیشنهاد کارواش بر اساس هوا) را دریافت کنم
              </label>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => {
                  if (fullName.trim().length < 3) {
                    toast.error("نام باید حداقل ۳ کاراکتر باشد.");
                    return;
                  }
                  saveMutation.mutate();
                }}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
                ذخیره تغییرات
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* تغییر رمز عبور */}
        <Card>
          <CardHeader>
            <CardTitle>تغییر رمز عبور</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="password">رمز عبور جدید</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">تکرار رمز عبور جدید</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </div>
            {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  if (password.length < 6) {
                    setPasswordError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
                    return;
                  }
                  if (password !== confirm) {
                    setPasswordError("رمز عبور و تکرار آن مطابقت ندارند.");
                    return;
                  }
                  setPasswordError(null);
                  passwordMutation.mutate();
                }}
                disabled={passwordMutation.isPending}
              >
                {passwordMutation.isPending && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
                تغییر رمز عبور
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* خروج از حساب */}
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">خروج از حساب کاربری</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              با خروج از حساب، برای دسترسی مجدد نیاز به ورود خواهید داشت.
            </p>
            <Button variant="destructive" onClick={handleSignOut}>
              <LogOut className="w-4 h-4 ml-2" />
              خروج از حساب
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
