import { useRef, useState, type ReactNode } from "react";
import { useMutation } from "convex/react";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo,
  Undo,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={active ? "secondary" : "ghost"}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(active && "text-primary")}
    >
      {children}
    </Button>
  );
}

function LinkButton({ editor, active }: { editor: Editor; active: boolean }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");

  const apply = () => {
    const href = url.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else chain.setLink({ href: /^(https?:|mailto:|\/)/.test(href) ? href : `https://${href}` }).run();
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setUrl(editor.getAttributes("link").href ?? "");
      }}
    >
      <PopoverTrigger
        render={
          <Button type="button" size="icon-sm" variant={active ? "secondary" : "ghost"} aria-label="Link" title="Link" />
        }
      >
        <Link2 />
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <Input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://exemplu.ro" />
          <Button type="submit" size="sm">
            {url.trim() ? "Aplică" : "Șterge"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function ImageButton({ editor }: { editor: Editor }) {
  const upload = useUpload();
  const imageUrl = useMutation(api.admin.blog.imageUrl);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const insert = async (file: File) => {
    setBusy(true);
    try {
      const src = await imageUrl({ storageId: await upload(file) });
      editor.chain().focus().setImage({ src, alt: file.name.replace(/\.[^.]+$/, "") }).run();
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi încărcată."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void insert(file);
        }}
      />
      <ToolButton label="Imagine" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Spinner /> : <ImagePlus />}
      </ToolButton>
    </>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const run = (fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => () => fn(editor.chain().focus()).run();

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b bg-card/95 p-1.5 backdrop-blur">
      <ToolButton label="Titlu" active={s.h2} onClick={run((c) => c.toggleHeading({ level: 2 }))}>
        <Heading2 />
      </ToolButton>
      <ToolButton label="Subtitlu" active={s.h3} onClick={run((c) => c.toggleHeading({ level: 3 }))}>
        <Heading3 />
      </ToolButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolButton label="Îngroșat" active={s.bold} onClick={run((c) => c.toggleBold())}>
        <Bold />
      </ToolButton>
      <ToolButton label="Cursiv" active={s.italic} onClick={run((c) => c.toggleItalic())}>
        <Italic />
      </ToolButton>
      <LinkButton editor={editor} active={s.link} />
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolButton label="Listă" active={s.bullet} onClick={run((c) => c.toggleBulletList())}>
        <List />
      </ToolButton>
      <ToolButton label="Listă numerotată" active={s.ordered} onClick={run((c) => c.toggleOrderedList())}>
        <ListOrdered />
      </ToolButton>
      <ToolButton label="Citat" active={s.quote} onClick={run((c) => c.toggleBlockquote())}>
        <Quote />
      </ToolButton>
      <ToolButton label="Separator" onClick={run((c) => c.setHorizontalRule())}>
        <Minus />
      </ToolButton>
      <ImageButton editor={editor} />
      <div className="ml-auto flex gap-0.5">
        <ToolButton label="Anulează" disabled={!s.canUndo} onClick={run((c) => c.undo())}>
          <Undo />
        </ToolButton>
        <ToolButton label="Refă" disabled={!s.canRedo} onClick={run((c) => c.redo())}>
          <Redo />
        </ToolButton>
      </div>
    </div>
  );
}

/** Rich text editor that reads and writes Markdown. */
export default function PostEditor({ initial, onChange }: { initial: string; onChange: (markdown: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      // Underline has no Markdown form, so it would be lost on save.
      StarterKit.configure({ underline: false, link: { openOnClick: false } }),
      Image,
      Markdown,
      Placeholder.configure({ placeholder: "Începe să scrii articolul…" }),
    ],
    content: initial,
    contentType: "markdown",
    editorProps: {
      attributes: {
        class:
          "prose prose-lg max-w-none min-h-[420px] px-5 py-6 focus:outline-none prose-headings:font-semibold prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground prose-a:text-primary prose-img:rounded-xl [&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.getMarkdown()),
  });

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b" />}
      <EditorContent editor={editor} />
    </div>
  );
}
