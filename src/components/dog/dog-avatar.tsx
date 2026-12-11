import { Dog } from "lucide-react";
import { cn } from "@/lib/utils.ts";

export default function DogAvatar({
  url,
  name,
  className,
}: {
  url: string | null;
  name: string;
  className?: string;
}) {
  return (
    <div className={cn("relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted", className)}>
      {url ? (
        <img src={url} alt={name} className="size-full object-cover" loading="lazy" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Dog className="size-1/2" aria-hidden />
        </div>
      )}
    </div>
  );
}
