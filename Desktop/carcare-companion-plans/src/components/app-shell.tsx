import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Car,
  LayoutDashboard,
  Wrench,
  BellRing,
  User,
  LogOut,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  PackageCheck,
  Store,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { PlanBanner } from "@/components/plan-banner";
import { logout } from "@/lib/api";
import { notifyAuthChanged } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { motion } from "framer-motion";

const NAV = [
  { to: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
  { to: "/vehicles", label: "خودروها", icon: Car },
  { to: "/maintenance", label: "سرویس‌ها", icon: Wrench },
  { to: "/recommendations", label: "بازارچه قطعات", icon: PackageCheck },
  { to: "/reminders", label: "یادآورها", icon: BellRing },
  { to: "/seller", label: "فروشگاه من", icon: Store },
  { to: "/billing", label: "اشتراک", icon: Sparkles },
  { to: "/profile", label: "پروفایل", icon: User },
] as const;
const ADMIN_NAV = { to: "/admin", label: "مدیریت پرداخت", icon: ShieldCheck } as const;

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { user } = useAuth();
  const nav = user?.role === "admin" ? [...NAV, ADMIN_NAV] : NAV;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await logout();
      notifyAuthChanged();
      navigate({ to: "/login", replace: true });
    } catch {
      toast.error("خروج از حساب انجام نشد. دوباره تلاش کنید.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 border-b bg-background/70 shadow-[0_1px_0_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold text-primary">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5">
              <img src="/images/logo.png" alt="لوگوی مراقب خودرو" className="size-full object-contain" />
            </span>
            <span className="text-base">مراقب خودرو</span>
          </Link>

          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                  pathname === item.to &&
                    "bg-primary/10 text-primary shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--primary)_30%,transparent)]",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="hidden md:inline-flex"
            >
              <LogOut className="size-4" />
              {signingOut ? "در حال خروج…" : "خروج"}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="منو"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="border-t bg-background px-4 py-2 md:hidden">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground",
                  pathname === item.to && "bg-accent text-accent-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-destructive"
            >
              <LogOut className="size-4" />
              {signingOut ? "در حال خروج…" : "خروج از حساب"}
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 md:pb-10">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">{title}</h1>
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
        <PlanBanner />
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
