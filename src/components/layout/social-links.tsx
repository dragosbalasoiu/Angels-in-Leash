import {
  FacebookLogo,
  InstagramLogo,
  TiktokLogo,
  YoutubeLogo,
} from "@phosphor-icons/react";
import { Globe } from "lucide-react";
import type { ComponentType } from "react";
import { useKennel } from "@/hooks/use-kennel.ts";

type IconProps = { className?: string; weight?: "regular" | "fill" };

const NETWORKS: Record<string, { label: string; Icon: ComponentType<IconProps> }> =
  {
    facebook: { label: "Facebook", Icon: FacebookLogo },
    instagram: { label: "Instagram", Icon: InstagramLogo },
    youtube: { label: "YouTube", Icon: YoutubeLogo },
    tiktok: { label: "TikTok", Icon: TiktokLogo },
  };

export default function SocialLinks() {
  const { socials } = useKennel();
  const entries = Object.entries(socials).filter(([, url]) => url);
  if (entries.length === 0) return null;
  return (
    <ul className="flex items-center gap-1">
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
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {net ? (
                <net.Icon className="size-5" weight="fill" />
              ) : (
                <Globe className="size-5" />
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
