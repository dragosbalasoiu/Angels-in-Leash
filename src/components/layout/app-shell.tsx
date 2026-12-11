import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ExternalLink, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import type { NavItem } from "@/lib/site.ts";
import Brand from "./brand.tsx";

const ITEM_CLASS =
  "flex cursor-pointer items-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-accent-foreground";

function NavList({
  items,
  rootPath,
  onNavigate,
}: {
  items: NavItem[];
  rootPath: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Secțiuni" className="flex flex-col gap-0.5">
      {items.map((item) => (
        <Link
          key={item.to + (item.params?.slug ?? "")}
          to={item.to}
          params={item.params}
          onClick={onNavigate}
          className={ITEM_CLASS}
          activeOptions={{ exact: item.to === rootPath }}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  const { signOut } = useAuth();
  return (
    <div className="flex flex-col gap-0.5 border-t pt-3">
      <Link to="/" className={ITEM_CLASS}>
        <ExternalLink className="mr-2 size-4" aria-hidden />
        Site-ul public
      </Link>
      <button
        type="button"
        onClick={() => void signOut({ returnTo: "/" })}
        className={ITEM_CLASS}
      >
        <LogOut className="mr-2 size-4" aria-hidden />
        Ieși din cont
      </button>
    </div>
  );
}

/** Shell for the portal and admin areas: sidebar on md+, burger menu below. */
export default function AppShell({
  label,
  items,
  rootPath,
  children,
}: {
  label: string;
  items: NavItem[];
  rootPath: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-5 border-r bg-sidebar p-4 md:flex">
        <div className="space-y-1 px-1">
          <Brand />
          <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
            {label}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList items={items} rootPath={rootPath} />
        </div>
        <SidebarFooter />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur md:justify-end">
          <div className="md:hidden">
            <Brand />
          </div>
          <div className="flex items-center gap-1">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    aria-label="Deschide meniul"
                  />
                }
              >
                <Menu />
              </SheetTrigger>
              <SheetContent side="left" className="gap-2">
                <SheetHeader>
                  <SheetTitle>{label}</SheetTitle>
                </SheetHeader>
                <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4">
                  <NavList
                    items={items}
                    rootPath={rootPath}
                    onNavigate={() => setOpen(false)}
                  />
                  <SidebarFooter />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
