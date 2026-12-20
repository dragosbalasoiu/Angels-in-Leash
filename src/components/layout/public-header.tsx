import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { useMe } from "@/hooks/use-me.ts";
import { usePageNav } from "@/hooks/use-page-nav.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { buildPublicNav } from "@/lib/site.ts";
import { cn } from "@/lib/utils.ts";
import Brand from "./brand.tsx";
import LanguageSwitch from "./language-switch.tsx";

const LINK_CLASS =
  "cursor-pointer whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground";

const TEXT = {
  ro: {
    signIn: "Intră în cont",
    admin: "Administrare",
    account: "Contul meu",
    nav: "Principal",
    openMenu: "Deschide meniul",
    menu: "Meniu",
  },
  en: {
    signIn: "Sign in",
    admin: "Admin",
    account: "My account",
    nav: "Main",
    openMenu: "Open menu",
    menu: "Menu",
  },
} satisfies Record<Locale, Record<string, string>>;

function AccountLink({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const { me } = useMe();
  const t = useT(TEXT);
  if (!user) {
    return (
      <Button
        render={<a href="/auth/sign-in" />}
        nativeButton={false}
        size="sm"
      >
        {t.signIn}
      </Button>
    );
  }
  const isAdmin = me?.role === "breeder" || me?.isSuperadmin;
  return (
    <Button
      render={
        <Link
          to={isAdmin ? "/admin" : "/portal"}
          onClick={onNavigate}
        />
      }
      nativeButton={false}
      size="sm"
    >
      {isAdmin ? t.admin : t.account}
    </Button>
  );
}

export default function PublicHeader() {
  const [open, setOpen] = useState(false);
  const t = useT(TEXT);
  const locale = useLocale();
  const kennel = useKennel();
  const nav = buildPublicNav(locale, kennel.breeds, kennel.features);
  const pages = usePageNav();
  const headerStyle = kennel.theme.headerStyle;
  // Custom pages sit just before Contact, which stays last.
  const split = nav.findIndex((item) => item.to === "/contact");
  const renderLinks = (extraClass: string, onClick?: () => void) => {
    const links = nav.map((item) => (
      <Link
        key={item.to + (item.params?.slug ?? "")}
        to={item.to}
        params={item.params}
        onClick={onClick}
        className={`${LINK_CLASS} ${extraClass}`}
        activeOptions={{ exact: item.to === "/" }}
      >
        {item.label}
      </Link>
    ));
    const custom = pages.map((p) => (
      <Link key={`p-${p.slug}`} to="/p/$slug" params={{ slug: p.slug }} onClick={onClick} className={`${LINK_CLASS} ${extraClass}`}>
        {p.title}
      </Link>
    ));
    const at = split < 0 ? links.length : split;
    return [...links.slice(0, at), ...custom, ...links.slice(at)];
  };
  return (
    <header
      className={cn(
        "z-40 border-b border-border bg-background/92 backdrop-blur-md supports-[backdrop-filter]:bg-background/85",
        headerStyle !== "minimal" && "sticky top-0",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6",
          headerStyle === "centered" && "lg:grid lg:grid-cols-[1fr_auto_1fr]",
        )}
      >
        <Brand />
        <nav
          aria-label={t.nav}
          className={cn("hidden items-center lg:flex", headerStyle === "centered" && "justify-center")}
        >
          {renderLinks("")}
        </nav>
        <div className={cn("flex items-center gap-2", headerStyle === "centered" && "justify-end")}>
          <LanguageSwitch />
          <div className="hidden lg:block">
            <AccountLink />
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label={t.openMenu}
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>{t.menu}</SheetTitle>
              </SheetHeader>
              <nav aria-label={t.nav} className="flex flex-col gap-1 px-2">
                {renderLinks("text-base", () => setOpen(false))}
              </nav>
              <div className="px-4">
                <AccountLink onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
