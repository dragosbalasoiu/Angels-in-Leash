import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils.ts";

/** Renders an article body. Raw HTML in the Markdown is ignored, so the output is safe. */
export default function MarkdownBody({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <div
      className={cn(
        "prose prose-lg max-w-none prose-neutral dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-primary prose-img:rounded-2xl",
        className,
      )}
    >
      <ReactMarkdown>{markdown}</ReactMarkdown>
    </div>
  );
}
