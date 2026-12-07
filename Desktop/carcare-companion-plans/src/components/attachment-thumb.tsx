import { FileText } from "lucide-react";
import { fileUrl, isPdfFile } from "@/lib/api";
import { cn } from "@/lib/utils";

/** پیش‌نمایش کوچک عکس مدرک (بیمه‌نامه / معاینه فنی) که با کلیک در تب جدید باز می‌شود */
export function AttachmentThumb({
  name,
  className,
  label = "مشاهده مدرک",
}: {
  name: string | null | undefined;
  className?: string;
  label?: string;
}) {
  if (!name) return null;
  const url = fileUrl(name);
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={label}
      aria-label={label}
      className={cn(
        "group relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background shadow-sm ring-primary/40 transition hover:ring-2",
        className,
      )}
    >
      {isPdfFile(name) ? (
        <FileText className="size-5 text-primary" />
      ) : (
        <img
          src={url}
          alt={label}
          loading="lazy"
          className="size-full object-cover transition duration-300 group-hover:scale-110"
        />
      )}
    </a>
  );
}
