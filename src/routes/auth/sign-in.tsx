import { useOauth, useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useAction, useConvex, useConvexAuth, useMutation } from "convex/react";
import { ArrowLeft, Loader2, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale } from "@/hooks/use-locale.ts";
import { errorMessage } from "@/lib/format.ts";

const TEXT = {
  ro: {
    signInTitle: "Intră în cont",
    signInSub: "Accesează panoul canisei sau portalul proprietarului.",
    googleBtn: "Continuă cu Google",
    orDivider: "sau cu cod pe email",
    emailLabel: "Adresă de email",
    emailPlaceholder: "nume@canisa.ro",
    sendCodeBtn: "Trimite codul de acces",
    codeSentHint: "Am trimis un cod din 6 cifre pe",
    codeLabel: "Cod din 6 cifre",
    codePlaceholder: "000000",
    verifyCodeBtn: "Verifică și intră în cont",
    changeEmail: "Schimbă adresa de email",
    resendCode: "Retrimite codul",
    backHome: "Înapoi la site",
    otpErrors: {
      INVALID_CODE: "Codul trebuie să aibă exact 6 cifre.",
      NO_ACTIVE_CODE: "Nu există un cod activ. Solicită unul nou.",
      EXPIRED_CODE: "Codul a expirat. Solicită unul nou.",
      TOO_MANY_ATTEMPTS: "Prea multe încercări. Solicită un cod nou.",
      INCORRECT_CODE: "Cod incorect. Verifică și încearcă din nou.",
    },
    otherError: "Autentificarea a eșuat. Încearcă din nou.",
  },
  en: {
    signInTitle: "Sign in",
    signInSub: "Access the kennel dashboard or owner portal.",
    googleBtn: "Continue with Google",
    orDivider: "or with email code",
    emailLabel: "Email address",
    emailPlaceholder: "you@kennel.com",
    sendCodeBtn: "Send sign-in code",
    codeSentHint: "We sent a 6-digit code to",
    codeLabel: "6-digit code",
    codePlaceholder: "000000",
    verifyCodeBtn: "Verify and sign in",
    changeEmail: "Change email address",
    resendCode: "Resend code",
    backHome: "Back to site",
    otpErrors: {
      INVALID_CODE: "Code must be 6 digits.",
      NO_ACTIVE_CODE: "No active code found. Request a new one.",
      EXPIRED_CODE: "Code expired. Request a new one.",
      TOO_MANY_ATTEMPTS: "Too many attempts. Request a new code.",
      INCORRECT_CODE: "Incorrect code. Please check and try again.",
    },
    otherError: "Authentication failed. Please try again.",
  },
} as const;

function resolveReturnTo(raw: string | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.toLowerCase().startsWith("/auth/")) return null;
  return raw;
}

export const Route = createFileRoute("/auth/sign-in")({
  validateSearch: (search: Record<string, unknown>) => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: SignInRoute,
});

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

function SignInRoute() {
  if (IS_DEMO_MODE) {
    return <Navigate to="/admin" replace />;
  }
  return <SignInPage />;
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function SignInPage() {
  const kennel = useKennel();
  const { isAuthenticated } = useConvexAuth();
  const { setSession } = useAuthActions();
  const { signIn: signInGoogle } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const requestEmailCode = useAction(api.emailAuth.requestEmailCode);
  const verifyEmailCode = useMutation(api.auth.verifyEmailCode);
  const convex = useConvex();
  const navigate = useNavigate();
  const { returnTo } = Route.useSearch();
  const locale = useLocale();
  const t = TEXT[locale];

  const [otpStep, setOtpStep] = useState<"email" | "code">("email");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const redirectAfterAuth = async () => {
    const me = await convex.query(api.users.me, {});
    const safeReturn = resolveReturnTo(returnTo);
    const target = safeReturn ?? (me?.role === "breeder" || me?.isSuperadmin ? "/admin" : "/portal");
    await navigate({ to: target as "/" });
  };

  useEffect(() => {
    if (isAuthenticated) {
      void redirectAfterAuth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    if (flowError) {
      toast.error(t.otherError);
    }
  }, [flowError, t.otherError]);

  const handleGoogle = async () => {
    setPending(true);
    try {
      await signInGoogle({
        redirectTo: `${window.location.origin}/auth/sign-in${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`,
      });
    } catch (err) {
      toast.error(errorMessage(err, t.otherError));
      setPending(false);
    }
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setDevCodeHint(null);
    try {
      const res = await requestEmailCode({ email: otpEmail.trim() });
      setOtpStep("code");
      if (res.devCode) setDevCodeHint(res.devCode);
      toast.success(locale === "en" ? "Code sent." : "Codul a fost trimis.");
    } catch (err) {
      toast.error(errorMessage(err, t.otherError));
    } finally {
      setPending(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      const res = await verifyEmailCode({
        email: otpEmail.trim(),
        code: otpCode.trim(),
      });
      if (res.status !== "complete") {
        const otpErrs = t.otpErrors as Record<string, string>;
        toast.error(otpErrs[res.error] ?? t.otherError);
        return;
      }
      await setSession(res.tokens);
      await redirectAfterAuth();
    } catch (err) {
      toast.error(errorMessage(err, t.otherError));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border bg-background p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight">{t.signInTitle}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {kennel.name} · {t.signInSub}
        </p>

        <div className="mt-6">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={pending}
            onClick={() => void handleGoogle()}
          >
            <GoogleIcon />
            {t.googleBtn}
          </Button>
        </div>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span>{t.orDivider}</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {otpStep === "email" ? (
          <form onSubmit={(e) => void handleRequestCode(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="otp-email">{t.emailLabel}</Label>
              <Input
                id="otp-email"
                type="email"
                required
                autoComplete="email"
                disabled={pending}
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
              {t.sendCodeBtn}
            </Button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerifyCode(e)} className="space-y-4">
            <p className="text-xs text-muted-foreground">
              {t.codeSentHint} <span className="font-medium text-foreground">{otpEmail}</span>.
            </p>
            {devCodeHint ? (
              <p className="rounded-lg border border-dashed bg-muted/50 px-3 py-2 font-mono text-xs">
                DEV OTP: <span className="font-semibold">{devCodeHint}</span>
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="otp-code">{t.codeLabel}</Label>
              <Input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                disabled={pending}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder={t.codePlaceholder}
                className="text-center font-mono text-lg tracking-[0.35em]"
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending || otpCode.length !== 6}>
              {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {t.verifyCodeBtn}
            </Button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setOtpStep("email");
                  setOtpCode("");
                  setDevCodeHint(null);
                }}
                className="text-muted-foreground hover:text-foreground hover:underline"
              >
                {t.changeEmail}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={(e) => void handleRequestCode(e)}
                className="font-medium text-primary hover:underline"
              >
                {t.resendCode}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
