import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

/** Card with a consistent header: title + subtitle on the left, period chip / tabs on the right. */
export function ChartCard({
  title,
  description,
  actions,
  footer,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("flex h-full flex-col overflow-hidden", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pb-1 pt-5">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-tight tracking-tight">{title}</h3>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className={cn("flex-1 px-2 pb-4 pt-2 sm:px-3", bodyClassName)}>{children}</div>
      {footer && <div className="border-t px-5 py-3">{footer}</div>}
    </Card>
  );
}
