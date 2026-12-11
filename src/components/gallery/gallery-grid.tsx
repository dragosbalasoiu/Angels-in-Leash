import { useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api.js";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog.tsx";
import { useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { cn } from "@/lib/utils.ts";

type Photo = FunctionReturnType<typeof api.publicSite.gallery>[number];

const FILTER_IDS = ["toate", "canisa", "proprietari"] as const;
type Filter = (typeof FILTER_IDS)[number];

const TEXT = {
  ro: {
    filters: { toate: "Toate", canisa: "La canisă", proprietari: "La proprietari" },
    group: "Filtru galerie",
    open: "Deschide fotografia",
    photo: "Fotografie",
  },
  en: {
    filters: { toate: "All", canisa: "At the kennel", proprietari: "With their families" },
    group: "Gallery filter",
    open: "Open photo",
    photo: "Photo",
  },
} satisfies Record<Locale, { filters: Record<Filter, string>; group: string; open: string; photo: string }>;

export default function GalleryGrid({ photos }: { photos: Photo[] }) {
  const t = useT(TEXT);
  const [filter, setFilter] = useState<Filter>("toate");
  const [open, setOpen] = useState<Photo | null>(null);
  const shown =
    filter === "toate" ? photos : photos.filter((p) => p.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex justify-center gap-1" role="group" aria-label={t.group}>
        {FILTER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              filter === id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {t.filters[id]}
          </button>
        ))}
      </div>
      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {shown.map((photo) => (
          <button
            key={photo._id}
            type="button"
            onClick={() => setOpen(photo)}
            className="mb-3 block w-full cursor-pointer overflow-hidden rounded-xl bg-muted"
            aria-label={photo.caption ?? t.open}
          >
            <img
              src={photo.url}
              alt={photo.caption ?? ""}
              loading="lazy"
              className="w-full transition-transform duration-300 hover:scale-[1.02]"
            />
          </button>
        ))}
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl p-2 sm:max-w-3xl">
          <DialogTitle className="sr-only">
            {open?.caption ?? t.photo}
          </DialogTitle>
          {open ? (
            <figure>
              <img
                src={open.url}
                alt={open.caption ?? ""}
                className="max-h-[80vh] w-full rounded-lg object-contain"
              />
              {open.caption ? (
                <figcaption className="p-2 text-center text-sm text-muted-foreground">
                  {open.caption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
