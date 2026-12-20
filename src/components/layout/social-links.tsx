import {
  FacebookLogo,
  InstagramLogo,
  TiktokLogo,
  YoutubeLogo,
} from "@phosphor-icons/react";
import { Globe } from "lucide-react";
import type { ComponentType } from "react";
import { useKennel } from "@/hooks/use-kennel.ts";
import { cn } from "@/lib/utils.ts";

type IconProps = { className?: string; weight?: "regular" | "fill" };

const NETWORKS: Record<string, { label: string; Icon: ComponentType<IconProps> }> =
  {
    facebook: { label: "Facebook", Icon: FacebookLogo },
    instagram: { label: "Instagram", Icon: InstagramLogo },
    youtube: { label: "YouTube", Icon: YoutubeLogo },
    tiktok: { label: "TikTok", Icon: TiktokLogo },
  };

export default function SocialLinks({
  size = "sm",
  className,
}: {
  size?: "sm" | "lg";
  className?: string;
}) {
  const { socials } = useKennel();
  const entries = Object.entries(socials).filter(([, url]) => url);
  if (entries.length === 0) return null;
  const large = size === "lg";
  return (
    <ul className={cn("flex items-center", large ? "gap-3" : "gap-1", className)}>
      {entries.map(([key, url]) => {
        const net = NETWORKS[key];
        const label = net?.label ?? key;
        return (
          <li key={key}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className={cn(
                "flex cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                large ? "size-12" : "size-9",
              )}
            >
              {net ? (
                <net.Icon className={large ? "size-7" : "size-5"} weight="fill" />
              ) : (
                <Globe className={large ? "size-7" : "size-5"} />
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
