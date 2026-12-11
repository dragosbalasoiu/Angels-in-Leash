import { useMemo } from "react";
import { ro } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatDate } from "@/lib/format.ts";

export type HealthCalendarMarker = {
  date: string;
  done: boolean;
};

export function isoToLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function localDateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function monthBounds(month: Date): { from: string; to: string } {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  start.setDate(start.getDate() - 7);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  end.setDate(end.getDate() + 7);
  return { from: localDateToIso(start), to: localDateToIso(end) };
}

/** Interactive month calendar highlighting today and color-coding scheduled, overdue and completed health events. */
export default function HealthCalendar({
  events,
  today,
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
}: {
  events: HealthCalendarMarker[];
  today: string;
  month: Date;
  onMonthChange: (month: Date) => void;
  selectedDate: string | null;
  onSelectDate: (iso: string | null) => void;
}) {
  const todayDate = useMemo(() => isoToLocalDate(today), [today]);

  const { overdue, scheduled, completed } = useMemo(() => {
    const byDate = new Map<string, { hasUndone: boolean; hasDone: boolean }>();
    for (const e of events) {
      const state = byDate.get(e.date) ?? { hasUndone: false, hasDone: false };
      if (e.done) state.hasDone = true;
      else state.hasUndone = true;
      byDate.set(e.date, state);
    }
    const overdueDates: Date[] = [];
    const scheduledDates: Date[] = [];
    const completedDates: Date[] = [];
    for (const [date, state] of byDate) {
      const d = isoToLocalDate(date);
      if (state.hasUndone) {
        if (date < today) overdueDates.push(d);
        else scheduledDates.push(d);
      } else if (state.hasDone) {
        completedDates.push(d);
      }
    }
    return { overdue: overdueDates, scheduled: scheduledDates, completed: completedDates };
  }, [events, today]);

  const selected = selectedDate ? isoToLocalDate(selectedDate) : undefined;

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-3">
      <div className="flex items-center justify-between px-1">
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={() => {
            onMonthChange(todayDate);
            onSelectDate(today);
          }}
        >
          Azi ({formatDate(today)})
        </Button>
        {selectedDate ? (
          <Button type="button" size="xs" variant="ghost" onClick={() => onSelectDate(null)}>
            Arată toate
          </Button>
        ) : null}
      </div>

      <Calendar
        mode="single"
        locale={ro}
        month={month}
        onMonthChange={onMonthChange}
        selected={selected}
        onSelect={(d) => {
          if (!d) {
            onSelectDate(null);
            return;
          }
          const iso = localDateToIso(d);
          onSelectDate(iso === selectedDate ? null : iso);
        }}
        today={todayDate}
        className="mx-auto w-fit p-0"
        modifiers={{ overdue, scheduled, completed }}
        modifiersClassNames={{
          today: "ring-2 ring-primary ring-offset-1 font-semibold",
          overdue: "bg-destructive/15 text-destructive font-semibold rounded-md",
          scheduled: "bg-amber-500/20 text-amber-900 dark:text-amber-200 font-semibold rounded-md",
          completed: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-medium rounded-md",
        }}
      />

      <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-2.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm ring-2 ring-primary" /> Azi
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-amber-500/35" /> Programat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-destructive/35" /> Întârziat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-emerald-500/35" /> Efectuat
        </span>
      </div>
    </div>
  );
}
