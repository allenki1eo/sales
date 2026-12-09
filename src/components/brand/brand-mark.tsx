import { Wine } from "lucide-react";
import { cn } from "@/lib/utils";

/** EAS app mark: gold glass on an espresso tile (matches the PWA icon). */
export function BrandMark({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#3a2519] to-[#140e0b] shadow-sm ring-1 ring-inset ring-white/10",
        className
      )}
    >
      <Wine className={cn("h-5 w-5 text-[#e7ab45]", iconClassName)} strokeWidth={1.9} />
    </div>
  );
}
