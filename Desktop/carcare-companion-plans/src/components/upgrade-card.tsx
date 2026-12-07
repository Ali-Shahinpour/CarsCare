import { Link } from "@tanstack/react-router";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shown in place of a locked feature: invites the user to upgrade. */
export function UpgradeCard({
  title,
  description,
  className,
  compact = false,
}: {
  title: string;
  description: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 text-center",
        compact ? "p-4" : "p-8",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <Lock className="size-5" />
      </span>
      <p className="font-bold text-slate-800">{title}</p>
      <p className="max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      <Button asChild size={compact ? "sm" : "default"}>
        <Link to="/billing">
          <Sparkles className="size-4" />
          ارتقای پلن
        </Link>
      </Button>
    </div>
  );
}
