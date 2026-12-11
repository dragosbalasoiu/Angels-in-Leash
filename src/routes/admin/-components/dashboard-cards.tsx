import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "@tanstack/react-router";
import { Baby, CalendarDays, CalendarHeart, Check, FileSignature, Inbox, ListChecks, Stethoscope, Wallet } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { DashboardCard as CardId } from "@/convex/shared/dashboard.ts";
import HealthCalendar, { isoToLocalDate, monthBounds } from "@/components/admin/health-calendar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatDate, formatLei, relativeDays } from "@/lib/format.ts";
import { HEALTH_TYPE_LABEL, LITTER_STATUS_LABEL, LITTER_STATUS_TONE } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";
import DashboardCard, { CardRow, CardSkeleton, EmptyLine, Stat } from "./dashboard-card.tsx";

const shortDate = (iso: string) => formatDate(iso.slice(0, 10));

function ReservationsCard() {
  const data = useQuery(api.admin.dashboard.reservations);
  return (
    <DashboardCard id="rezervari" icon={ListChecks} title="Rezervări" to="/admin/lista-asteptare">
      {data === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={data.pending} label="în așteptare" capped={data.capped} />
            <Stat value={data.confirmed} label="confirmate" capped={data.capped} />
          </div>
          {data.latest.length === 0 ? (
            <EmptyLine>Nicio cerere nouă.</EmptyLine>
          ) : (
            <ul className="divide-y">
              {data.latest.map((r) => (
                <CardRow
                  key={r._id}
                  title={r.name}
                  meta={shortDate(r.requestedAt)}
                  link={(p) => <Link to="/admin/lista-asteptare" {...p} />}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

function MessagesCard() {
  const data = useQuery(api.admin.dashboard.messages);
  return (
    <DashboardCard id="mesaje" icon={Inbox} title="Mesaje" to="/admin/mesaje">
      {data === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-3">
          <Stat value={data.unread} label="necitite" capped={data.capped} />
          {data.latest.length === 0 ? (
            <EmptyLine>Ai citit tot.</EmptyLine>
          ) : (
            <ul className="divide-y">
              {data.latest.map((m) => (
                <CardRow
                  key={m._id}
                  title={m.name}
                  meta={shortDate(m.sentAt)}
                  link={(p) => <Link to="/admin/mesaje" {...p} />}
                >
                  {m.preview}
                </CardRow>
              ))}
            </ul>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

function HealthCard({ today }: { today: string }) {
  const data = useQuery(api.admin.dashboard.health, { today });
  return (
    <DashboardCard id="sanatate" icon={Stethoscope} title="Sănătate" to="/admin/caini">
      {data === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={data.overdue} label="întârziate" tone="alert" capped={data.capped} />
            <Stat value={data.upcoming} label="în 14 zile" capped={data.capped} />
          </div>
          {data.items.length === 0 ? (
            <EmptyLine>Nimic programat în următoarele două săptămâni.</EmptyLine>
          ) : (
            <ul className="divide-y">
              {data.items.map((e) => (
                <CardRow
                  key={e._id}
                  title={`${e.dogName} · ${e.title}`}
                  meta={<span className={cn(e.date < today && "text-destructive")}>{relativeDays(e.date, today)}</span>}
                  link={(p) =>
                    e.litterId ? (
                      <Link to="/admin/fatari/$litterId" params={{ litterId: e.litterId }} search={{ tab: "sanatate" }} {...p} />
                    ) : (
                      <Link to="/admin/caini/$dogId" params={{ dogId: e.dogId }} search={{ tab: "sanatate" }} {...p} />
                    )
                  }
                >
                  {HEALTH_TYPE_LABEL[e.type]}
                </CardRow>
              ))}
            </ul>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

function HealthCalendarCard({ today }: { today: string }) {
  const [month, setMonth] = useState(() => isoToLocalDate(today));
  const [selectedDate, setSelectedDate] = useState<string | null>(today);
  const bounds = monthBounds(month);
  const events = useQuery(api.admin.health.monthCalendar, bounds);
  const setDone = useMutation(api.admin.health.setDone);

  const markers = (events ?? []).map((e) => ({
    date: e.date,
    done: e.doneCount === e.totalCount,
  }));
  const shown = events
    ? selectedDate
      ? events.filter((e) => e.date === selectedDate)
      : events.filter((e) => e.doneCount < e.totalCount).slice(0, 5)
    : [];

  return (
    <DashboardCard id="calendar_sanatate" icon={CalendarDays} title="Calendar sănătate" to="/admin/caini">
      {events === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-3">
          <HealthCalendar
            events={markers}
            today={today}
            month={month}
            onMonthChange={setMonth}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
          {shown.length === 0 ? (
            <EmptyLine>
              {selectedDate ? `Niciun eveniment pe ${formatDate(selectedDate)}.` : "Nimic neefectuat în această lună."}
            </EmptyLine>
          ) : (
            <ul className="divide-y">
              {shown.map((e) => {
                const allDone = e.doneCount === e.totalCount;
                return (
                  <li key={e.key} className="flex items-center gap-2 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={e.litterId ? "/admin/fatari/$litterId" : "/admin/caini/$dogId"}
                        params={e.litterId ? { litterId: e.litterId } : { dogId: e.dogId }}
                        search={{ tab: "sanatate" }}
                        className="block truncate text-sm font-medium hover:underline"
                      >
                        {e.targetLabel} · {e.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(e.date)} · {HEALTH_TYPE_LABEL[e.type]}
                        {allDone ? " · Efectuat" : e.date < today ? " · Întârziat" : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant={allDone ? "ghost" : "secondary"}
                      onClick={() => void setDone({ eventIds: e.eventIds, done: !allDone })}
                    >
                      <Check aria-hidden />
                      {allDone ? "Efectuat" : "Făcut"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

function HeatsCard({ today }: { today: string }) {
  const data = useQuery(api.admin.dashboard.heats, { today });
  return (
    <DashboardCard id="calduri" icon={CalendarHeart} title="Călduri și gestații" to="/admin/monte">
      {data === undefined ? (
        <CardSkeleton />
      ) : data.length === 0 ? (
        <EmptyLine>Nicio căldură estimată încă. Înregistrează căldurile la Monte.</EmptyLine>
      ) : (
        <ul className="divide-y">
          {data.map((d) => (
            <li key={d._id} className="flex min-w-0 text-sm">
              <Link
                to="/admin/caini/$dogId"
                params={{ dogId: d._id }}
                search={{ tab: "calduri" }}
                className={cn(
                  "-mx-2 flex min-w-0 flex-1 cursor-pointer items-baseline justify-between gap-3 rounded-lg px-2 py-2 hover:bg-muted/60",
                  d.heatStatus === "in_calduri" && "bg-destructive/10 hover:bg-destructive/15",
                  d.heatStatus === "curand" && "bg-accent hover:bg-accent/70",
                )}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium">
                    <span className="truncate">{d.name}</span>
                    {d.heatStatus === "in_calduri" ? (
                      <StatusBadge tone="alert" className="shrink-0">În călduri</StatusBadge>
                    ) : d.heatStatus === "curand" ? (
                      <StatusBadge tone="wait" className="shrink-0">Curând în călduri</StatusBadge>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {d.heatStatus === "in_calduri" && d.heatStart
                      ? `Din ${formatDate(d.heatStart)}`
                      : d.dueDate
                        ? `Fătare estimată ${formatDate(d.dueDate)}`
                        : `Căldură estimată ${formatDate(d.nextHeat)}`}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {relativeDays(
                    d.heatStatus === "in_calduri" && d.heatStart ? d.heatStart : (d.dueDate ?? d.nextHeat ?? today),
                    today,
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function LittersCard() {
  const data = useQuery(api.admin.dashboard.litters);
  return (
    <DashboardCard id="fatari" icon={Baby} title="Fătări active" to="/admin/fatari">
      {data === undefined ? (
        <CardSkeleton />
      ) : data.length === 0 ? (
        <EmptyLine>Nicio fătare în desfășurare.</EmptyLine>
      ) : (
        <ul className="divide-y">
          {data.map((l) => (
            <li key={l._id} className="flex min-w-0 text-sm">
              <Link
                to="/admin/fatari/$litterId"
                params={{ litterId: l._id }}
                className="-mx-2 flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {l.puppies > 0
                      ? `${l.puppies} pui · ${l.available} disponibili`
                      : l.expectedDate
                        ? `Estimată ${formatDate(l.expectedDate)}`
                        : (l.damName ?? "")}
                  </p>
                </div>
                <StatusBadge tone={LITTER_STATUS_TONE[l.status]} className="shrink-0">
                  {LITTER_STATUS_LABEL[l.status]}
                </StatusBadge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function ContractsCard() {
  const data = useQuery(api.admin.dashboard.contracts);
  return (
    <DashboardCard id="contracte" icon={FileSignature} title="Contracte" to="/admin/contracte">
      {data === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-3">
          <Stat value={data.awaiting} label="așteaptă semnătura" capped={data.capped} />
          {data.latest.length === 0 ? (
            <EmptyLine>Toate contractele trimise sunt semnate.</EmptyLine>
          ) : (
            <ul className="divide-y">
              {data.latest.map((c) => (
                <CardRow
                  key={c._id}
                  title={c.name}
                  meta={shortDate(c.sentAt)}
                  link={(p) => <Link to="/admin/contracte" {...p} />}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

function Money({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("font-mono tabular-nums", value < 0 && "text-destructive")}>
        {value < 0 ? "−" : ""}
        {formatLei(Math.abs(value))}
      </dd>
    </div>
  );
}

function FinanceCard({ today }: { today: string }) {
  const data = useQuery(api.admin.dashboard.finance, { today });
  return (
    <DashboardCard id="finante" icon={Wallet} title="Finanțe" to="/admin/finante">
      {data === undefined ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-4">
          <div>
            <p
              className={cn(
                "truncate font-mono text-3xl font-medium tabular-nums",
                data.yearTotals.profit < 0 ? "text-destructive" : "text-primary",
              )}
            >
              {data.yearTotals.profit < 0 ? "−" : ""}
              {formatLei(Math.abs(data.yearTotals.profit))}
            </p>
            <p className="text-xs text-muted-foreground">profit în {data.year}</p>
          </div>
          <dl className="space-y-1.5">
            <Money label={`Încasări ${data.year}`} value={data.yearTotals.income} />
            <Money label={`Cheltuieli ${data.year}`} value={-data.yearTotals.expenses} />
            <Money label="Profit luna aceasta" value={data.monthTotals.profit} />
          </dl>
        </div>
      )}
    </DashboardCard>
  );
}

/** Renders the card for one id. */
export default function DashboardCardById({ id, today }: { id: CardId; today: string }) {
  switch (id) {
    case "rezervari":
      return <ReservationsCard />;
    case "mesaje":
      return <MessagesCard />;
    case "sanatate":
      return <HealthCard today={today} />;
    case "calendar_sanatate":
      return <HealthCalendarCard today={today} />;
    case "calduri":
      return <HeatsCard today={today} />;
    case "fatari":
      return <LittersCard />;
    case "contracte":
      return <ContractsCard />;
    case "finante":
      return <FinanceCard today={today} />;
  }
}
