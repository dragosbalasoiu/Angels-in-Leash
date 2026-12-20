import { Link } from "@tanstack/react-router";
import { useKennel } from "@/hooks/use-kennel.ts";
import { cn } from "@/lib/utils.ts";

/** Kennel logo + name fallback. Preserves metallic gold / color logos without dark inversion. */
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
          className="h-10 w-auto sm:h-11"
          width={64}
          height={44}
        />
      ) : (
        <span className="font-serif text-lg font-semibold tracking-tight">
          {kennel.name}
        </span>
      )}
    </Link>
  );
}
