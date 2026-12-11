import { Link } from "@tanstack/react-router";
import { useKennel } from "@/hooks/use-kennel.ts";
import { cn } from "@/lib/utils.ts";

/** Kennel logo + name fallback. The uploaded logo is dark line art, so it inverts in dark mode. */
export default function Brand({ className }: { className?: string }) {
  const kennel = useKennel();
  return (
    <Link
      to="/"
      aria-label={kennel.name}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-md text-foreground",
        className,
      )}
    >
      {kennel.logoUrl ? (
        <img
          src={kennel.logoUrl}
          alt={kennel.name}
          className="h-8 w-auto dark:invert"
          width={54}
          height={32}
        />
      ) : (
        <span className="font-serif text-lg font-semibold tracking-tight">
          {kennel.name}
        </span>
      )}
    </Link>
  );
}
