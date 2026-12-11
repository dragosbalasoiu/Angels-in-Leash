import { Fragment } from "react";
import { cn } from "@/lib/utils.ts";

const PLACEHOLDER_RE = /(\{\{\s*[a-z_]+\s*\}\})/g;
const IS_PLACEHOLDER = /^\{\{\s*[a-z_]+\s*\}\}$/;

/** Text with any leftover `{{var}}` shown as a highlighted blank. */
function Inline({ text }: { text: string }) {
  return text.split(PLACEHOLDER_RE).map((part, i) =>
    IS_PLACEHOLDER.test(part) ? (
      <mark key={i} className="rounded bg-accent px-1 font-mono text-[0.85em] text-accent-foreground">
        {part.replace(/[{}\s]/g, "")}
      </mark>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type Block = { kind: "h"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: string[] };

function parse(body: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("# ")) blocks.push({ kind: "h", text: line.slice(2) });
    else if (line.startsWith("- ")) {
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === "ul") prev.items.push(line.slice(2));
      else blocks.push({ kind: "ul", items: [line.slice(2)] });
    } else blocks.push({ kind: "p", text: line });
  }
  return blocks;
}

/** Renders contract text: "# " lines are headings, "- " lines are bullets. */
export default function ContractBody({ body, className }: { body: string; className?: string }) {
  return (
    <div className={cn("space-y-3 text-[0.95rem] leading-relaxed", className)}>
      {parse(body).map((b, i) =>
        b.kind === "h" ? (
          <h2 key={i} className="pt-4 text-lg font-semibold tracking-tight">
            <Inline text={b.text} />
          </h2>
        ) : b.kind === "ul" ? (
          <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-primary">
            {b.items.map((item, j) => (
              <li key={j}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Inline text={b.text} />
          </p>
        ),
      )}
    </div>
  );
}
