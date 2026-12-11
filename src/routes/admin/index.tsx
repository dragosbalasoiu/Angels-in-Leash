import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMutation, useQuery } from "convex/react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { DASHBOARD_CARDS, normalizeLayout, type DashboardCard } from "@/convex/shared/dashboard.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useMe } from "@/hooks/use-me.ts";
import { errorMessage, todayIso } from "@/lib/format.ts";
import DashboardCardById from "./-components/dashboard-cards.tsx";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Dashboard" }] }),
  component: Page,
});

function greeting(name: string | null): string {
  const first = name?.split(" ")[0];
  return first ? `Bună, ${first}` : "Bună";
}

function Board({ saved }: { saved: DashboardCard[] }) {
  const saveLayout = useMutation(api.admin.dashboard.saveLayout).withOptimisticUpdate((store, { order }) => {
    store.setQuery(api.admin.dashboard.layout, {}, normalizeLayout(order));
  });
  // Today is fixed for the visit so the card queries keep stable arguments.
  const [today] = useState(todayIso);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const persist = async (order: DashboardCard[]) => {
    try {
      await saveLayout({ order });
    } catch (error) {
      toast.error(errorMessage(error, "Ordinea nu a putut fi salvată."));
    }
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = saved.findIndex((id) => id === active.id);
    const to = saved.findIndex((id) => id === over.id);
    if (from < 0 || to < 0) return;
    void persist(arrayMove(saved, from, to));
  };

  const isDefault = saved.every((id, i) => id === DASHBOARD_CARDS[i]);

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={saved} strategy={rectSortingStrategy}>
          <div className="grid gap-4 md:grid-cols-2">
            {saved.map((id) => (
              <DashboardCardById key={id} id={id} today={today} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {!isDefault ? (
        <div className="flex justify-center pt-6">
          <Button variant="ghost" size="sm" onClick={() => void persist([...DASHBOARD_CARDS])}>
            <RotateCcw aria-hidden />
            Ordinea implicită
          </Button>
        </div>
      ) : null}
    </>
  );
}

function Page() {
  const { me } = useMe();
  const layout = useQuery(api.admin.dashboard.layout);
  return (
    <div className="mx-auto max-w-6xl">
      <AdminHeader
        title={greeting(me?.name ?? null)}
        description="Ce cere atenție azi. Trage de mâner ca să rearanjezi cardurile."
      />
      {layout === undefined || layout === null ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-60 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <Board saved={layout} />
      )}
    </div>
  );
}
