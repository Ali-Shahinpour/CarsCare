import type { ReactNode } from "react";
import { Inbox, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CarLoader } from "@/components/upload-animations";
import { LottieSlot } from "@/components/lottie-slot";

export function LoadingState({ label = "در حال بارگذاری…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card py-12 text-sm text-muted-foreground">
      <LottieSlot src="/lottie/car-loading.json" className="flex h-16 w-40 items-center justify-center" fallback={<CarLoader />} />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 py-12 text-center">
      <AlertTriangle className="size-6 text-destructive" />
      <p className="max-w-md px-4 text-sm text-destructive">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          تلاش مجدد
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Inbox className="size-6" />
      </span>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="max-w-md px-6 text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
