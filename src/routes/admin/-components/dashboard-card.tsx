import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowUpRight, GripVertical, type LucideIcon } from "lucide-react";
import type { RoutePath } from "@/router.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

/** Big number with a caption, e.g. "12 în așteptare". */
export function Stat({ value, label, capped, tone }: { value: number; label: string; capped?: boolean; tone?: "alert" }) {
  return (
    <div className="min-w-0">
      <p className={cn("font-mono text-3xl font-medium tabular-nums", tone === "alert" && value > 0 ? "text-destructive" : "text-foreground")}>
        {value}
        {capped ? "+" : ""}
      </p>
      <p className="truncate text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-9 w-24" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}

/** Wraps a row's content in a typed link; each card supplies its own destination. */
export type RowLink = (props: { className: string; children: ReactNode }) => ReactNode;

const LINK_CLASS = "-mx-2 block min-w-0 flex-1 cursor-pointer rounded-lg px-2 py-2 hover:bg-muted/60";

/** List row inside a card. */
export function CardRow({
  title,
  meta,
  children,
  link,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  link?: RowLink;
}) {
  const content = (
    <div className="flex min-w-0 items-baseline justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        {children ? <p className="truncate text-xs text-muted-foreground">{children}</p> : null}
      </div>
      {meta ? <span className="shrink-0 font-mono text-xs text-muted-foreground">{meta}</span> : null}
    </div>
  );
  return <li className="flex min-w-0 text-sm">{link ? link({ className: LINK_CLASS, children: content }) : <div className="py-2">{content}</div>}</li>;
}

export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>;
}

/** Draggable dashboard card: handle on the left, link to the full page on the right. */
export default function DashboardCard({
  id,
  icon: Icon,
  title,
  to,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  to: RoutePath;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs",
        isDragging && "relative z-10 shadow-lg ring-2 ring-primary/40",
      )}
      aria-label={title}
    >
      <header className="flex items-center gap-2">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="-ml-2 flex size-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
          aria-label={`Mută cardul ${title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="flex-1 truncate font-semibold">{title}</h2>
        <Link
          to={to}
          className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={`Deschide ${title}`}
        >
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}
