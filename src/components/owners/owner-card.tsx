import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { Mail, MapPin, Navigation, PawPrint, Pencil, Phone, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { OwnerCard as Owner } from "@/convex/admin/owners.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { ageLabel, errorMessage, formatLei } from "@/lib/format.ts";
import { SEX_LABEL } from "@/lib/labels.ts";

function navigationLinks(raw: string): { maps: string; waze: string | null } {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    const coords = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? trimmed.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coords) {
      return {
        maps: trimmed,
        waze: `https://waze.com/ul?ll=${coords[1]},${coords[2]}&navigate=yes`,
      };
    }
    const place = trimmed.match(/\/maps\/place\/([^/@?]+)/);
    return {
      maps: trimmed,
      waze: place ? `https://waze.com/ul?q=${encodeURIComponent(decodeURIComponent(place[1].replace(/\+/g, " ")))}&navigate=yes` : null,
    };
  }
  const q = encodeURIComponent(trimmed);
  return {
    maps: `https://www.google.com/maps/search/?api=1&query=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  };
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Contact, dogs and money situation for one owner. */
export default function OwnerCard({
  owner,
  onEdit,
  onReserve,
}: {
  owner: Owner;
  onEdit: () => void;
  onReserve: () => void;
}) {
  const remove = useMutation(api.admin.owners.remove);
  const promote = useMutation(api.admin.settings.promoteToAdmin);
  const [showExternal, setShowExternal] = useState(false);
  const label = owner.name ?? owner.email ?? "Fără nume";
  const contact = [
    owner.email ? { icon: Mail, text: owner.email, href: `mailto:${owner.email}` } : null,
    owner.phone ? { icon: Phone, text: owner.phone, href: `tel:${owner.phone}` } : null,
    owner.city ? { icon: MapPin, text: owner.city, href: null } : null,
  ].filter((c) => c !== null);
  const { finance } = owner;

  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-sm font-medium text-primary">
          {initials(label) || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{label}</h3>
          <div className="pt-1">
            {owner.hasAccount ? (
              <StatusBadge tone="ok">Cont activ</StatusBadge>
            ) : (
              <StatusBadge tone="neutral">Nu s-a autentificat încă</StatusBadge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" aria-label={`Editează ${label}`} onClick={onEdit}>
            <Pencil aria-hidden />
          </Button>
          <ConfirmAction
            trigger={
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground hover:text-primary"
                aria-label={`Transformă ${label} în admin`}
                title="Transformă în admin"
              >
                <ShieldCheck aria-hidden />
              </Button>
            }
            title="Transformi în administrator?"
            description={`„${label}” va primi acces complet la panoul de administrare al canisei.`}
            confirmLabel="Fă admin"
            onConfirm={async () => {
              try {
                await promote({ userId: owner._id });
                toast.success(`${label} este acum administrator.`);
              } catch (error) {
                toast.error(errorMessage(error, "Rolul nu a putut fi schimbat."));
              }
            }}
          />
          <ConfirmAction
            trigger={
              <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" aria-label={`Șterge ${label}`}>
                <Trash2 aria-hidden />
              </Button>
            }
            title="Ștergi contul?"
            description={`Contul „${label}” va fi șters definitiv.`}
            confirmLabel="Șterge"
            onConfirm={async () => {
              try {
                await remove({ id: owner._id });
                toast.success("Contul a fost șters.");
              } catch (error) {
                toast.error(errorMessage(error, "Contul nu a putut fi șters."));
              }
            }}
          />
        </div>
      </header>

      {contact.length > 0 || owner.mapsUrl ? (
        <ul className="space-y-1 text-sm">
          {contact.map((c) => (
            <li key={c.text} className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <c.icon className="size-3.5 shrink-0" aria-hidden />
              {c.href ? (
                <a href={c.href} className="truncate hover:text-foreground">
                  {c.text}
                </a>
              ) : (
                <span className="truncate">{c.text}</span>
              )}
            </li>
          ))}
          {owner.mapsUrl ? (
            <li className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <Navigation className="size-3.5 shrink-0 text-primary" aria-hidden />
              {(() => {
                const nav = navigationLinks(owner.mapsUrl);
                return (
                  <span className="flex items-center gap-2.5 truncate">
                    <a
                      href={nav.maps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline"
                    >
                      Google Maps
                    </a>
                    {nav.waze ? (
                      <>
                        <span aria-hidden>·</span>
                        <a
                          href={nav.waze}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline"
                        >
                          Waze
                        </a>
                      </>
                    ) : null}
                  </span>
                );
              })()}
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="flex-1 space-y-2">
        <p className="text-xs text-muted-foreground">Câini</p>
        {owner.dogs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Niciun câine predat încă.</p>
        ) : (
          <ul className="space-y-2">
            {owner.dogs.map((d) => (
              <li key={d._id}>
                <Link
                  to="/admin/caini/$dogId"
                  params={{ dogId: d._id }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg p-1 -m-1 hover:bg-muted"
                >
                  <DogAvatar url={d.photoUrl} name={d.name} className="size-9 rounded-lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{dogDisplayName(d)}</span>
                    <span className="block text-xs text-muted-foreground">{SEX_LABEL[d.sex]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {owner.externalPets.length > 0 ? (
          <div className="pt-1">
            <Button type="button" size="xs" variant="outline" onClick={() => setShowExternal(true)}>
              <PawPrint className="size-3.5" aria-hidden />
              Vezi animale externe ({owner.externalPets.length})
            </Button>
          </div>
        ) : null}
      </div>

      <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 font-mono">
        {[
          { label: "Total", value: finance.hasPrice ? formatLei(finance.total) : "–" },
          { label: "Plătit", value: formatLei(finance.paid) },
          { label: "Sold", value: finance.hasPrice ? formatLei(finance.balance) : "–" },
        ].map((c) => (
          <div key={c.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{c.label}</dt>
            <dd className="truncate text-sm font-medium">{c.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {owner.reservationCount === 0 ? "Nicio rezervare" : `${owner.reservationCount} rezervări`}
        </span>
        <Button size="sm" variant="secondary" onClick={onReserve}>
          Adaugă rezervare
        </Button>
      </div>
      {showExternal ? (
        <Dialog open={showExternal} onOpenChange={setShowExternal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Animale externe — {label}</DialogTitle>
            </DialogHeader>
            <ul className="space-y-3">
              {owner.externalPets.map((pet) => (
                <li key={pet._id} className="space-y-1.5 rounded-xl border bg-muted/30 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{pet.name}</span>
                    {pet.speciesBreed ? <StatusBadge tone="neutral">{pet.speciesBreed}</StatusBadge> : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {SEX_LABEL[pet.sex]}
                    {pet.birthDate ? ` · ${ageLabel(pet.birthDate)}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
                    <span>{pet.healthCount} sănătate</span>
                    <span>·</span>
                    <span>{pet.weightCount} cântăriri</span>
                    {pet.sex === "femela" ? (
                      <>
                        <span>·</span>
                        <span>{pet.heatCount} călduri</span>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      ) : null}
    </article>
  );
}
