import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Letter } from "@/convex/shared/match.ts";
import LetterQuestion from "@/components/questionnaire/letter-question.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { errorMessage } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

type Questions = FunctionReturnType<typeof api.compat.questions>;
type Result = FunctionReturnType<typeof api.compat.submit>;

const TEXT = {
  ro: {
    answersCount: (letter: string, pct: number) => `răspunsuri ${letter} · ${pct}%`,
    meaningHeading: "Ce înseamnă răspunsurile tale",
    reserve: "Cere o rezervare",
    retake: "Reia chestionarul",
    progress: "Progres",
    seeResult: "Vezi rezultatul",
    anonymous: "Rezultatul se salvează anonim, fără date personale.",
    answerAll: "Răspunde la toate întrebările ca să vezi rezultatul.",
    submitFailed: "Rezultatul nu a putut fi calculat.",
  },
  en: {
    answersCount: (letter: string, pct: number) => `${letter} answers · ${pct}%`,
    meaningHeading: "What your answers mean",
    reserve: "Request a reservation",
    retake: "Retake the test",
    progress: "Progress",
    seeResult: "See my result",
    anonymous: "Your result is saved anonymously, with no personal data.",
    answerAll: "Answer all the questions to see your result.",
    submitFailed: "Your result could not be calculated.",
  },
} satisfies Record<Locale, {
  answersCount: (letter: string, pct: number) => string;
  meaningHeading: string;
  reserve: string;
  retake: string;
  progress: string;
  seeResult: string;
  anonymous: string;
  answerAll: string;
  submitFailed: string;
}>;

function ResultView({ result, onReset }: { result: Result; onReset: () => void }) {
  const t = useT(TEXT);
  const total = result.counts.A + result.counts.B + result.counts.C;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-5 rounded-2xl border bg-card p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary font-mono text-3xl text-primary-foreground">
            {result.verdict}
          </span>
          {result.subtitle ? (
            <p className="font-mono text-xs tracking-[0.18em] text-primary uppercase">{result.subtitle}</p>
          ) : null}
          <h2 className="text-2xl font-semibold text-balance">{result.title}</h2>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {(["A", "B", "C"] as const).map((l) => (
            <div key={l} className={l === result.verdict ? "rounded-lg bg-accent p-2" : "rounded-lg bg-muted/60 p-2"}>
              <p className="font-mono text-lg">{result.counts[l]}</p>
              <p className="text-xs text-muted-foreground">
                {t.answersCount(l, total ? Math.round((result.counts[l] / total) * 100) : 0)}
              </p>
            </div>
          ))}
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-pretty whitespace-pre-line">{result.body}</div>
      </section>

      <section className="space-y-4">
        <h3 className="text-center text-lg font-semibold">{t.meaningHeading}</h3>
        <ol className="space-y-3">
          {result.details.map((d, i) => (
            <li key={d._id} className="space-y-2 rounded-2xl border bg-card p-4">
              <p className="flex gap-2 text-sm font-medium">
                <span className="font-mono text-primary">{String(i + 1).padStart(2, "0")}</span>
                {d.label}
              </p>
              <p className="flex gap-2 text-sm">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-[10px] text-primary-foreground">
                  {d.letter}
                </span>
                <span className="text-muted-foreground">{d.text}</span>
              </p>
              {d.meaning ? <p className="border-l-2 border-primary/40 pl-3 text-sm text-pretty">{d.meaning}</p> : null}
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" render={<Link to="/lista-asteptare" />} nativeButton={false}>
          {t.reserve}
        </Button>
        <Button size="lg" variant="secondary" onClick={onReset}>
          <RotateCcw aria-hidden />
          {t.retake}
        </Button>
      </div>
    </div>
  );
}

export default function CompatQuiz({ questions }: { questions: Questions }) {
  const t = useT(TEXT);
  const locale = useLocale();
  const submit = useMutation(api.compat.submit);
  const [answers, setAnswers] = useState<Record<string, Letter>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const done = questions.filter((q) => answers[q._id]).length;

  const send = async () => {
    setShowErrors(true);
    if (done < questions.length) {
      toast.error(t.answerAll);
      return;
    }
    setBusy(true);
    try {
      setResult(await submit({ answers, locale }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      // Server messages are Romanian, so English visitors get the English fallback
      toast.error(locale === "en" ? t.submitFailed : errorMessage(error, t.submitFailed));
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ResultView
        result={result}
        onReset={() => {
          setResult(null);
          setAnswers({});
          setShowErrors(false);
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="sticky top-16 z-10 -mx-1 space-y-1.5 rounded-xl bg-background/90 px-1 py-2 backdrop-blur">
        <div className="flex justify-between font-mono text-xs text-muted-foreground">
          <span>{t.progress}</span>
          <span>
            {done}/{questions.length}
          </span>
        </div>
        <Progress aria-label={t.progress} value={questions.length ? (done / questions.length) * 100 : 0} />
      </div>
      <div className="space-y-8 rounded-2xl border bg-card p-5 sm:p-7">
        {questions.map((q, i) => {
          const header = i === 0 || questions[i - 1].section !== q.section ? q.section : null;
          return (
            <div key={q._id} className="space-y-6">
              {header ? (
                <h2 className="border-b border-dashed pb-2 font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">{header}</h2>
              ) : null}
              <LetterQuestion
                id={`cq-${q._id}`}
                index={i + 1}
                label={q.label}
                options={q.options}
                value={answers[q._id]}
                onChange={(l) => setAnswers((prev) => ({ ...prev, [q._id]: l }))}
                invalid={showErrors && !answers[q._id]}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-center">
        <Button size="lg" className="px-6" disabled={busy} onClick={() => void send()}>
          {busy ? <Spinner /> : null}
          {t.seeResult}
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">{t.anonymous}</p>
    </div>
  );
}
