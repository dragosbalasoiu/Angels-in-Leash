import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog.tsx";
import { useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

type Photo = {
  _id: string;
  url: string;
  caption?: string | null;
};

const TEXT = {
  ro: {
    open: "Deschide fotografia",
    photo: "Fotografie",
  },
  en: {
    open: "Open photo",
    photo: "Photo",
  },
} satisfies Record<Locale, { open: string; photo: string }>;

export default function GalleryGrid({ photos }: { photos: Photo[] }) {
  const t = useT(TEXT);
  const [open, setOpen] = useState<Photo | null>(null);

  return (
    <div className="space-y-6">
      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {photos.map((photo) => (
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
