// Cookie consent lives in localStorage and is read only in the browser.
export type Consent = "accepted" | "rejected";

const KEY = "cookie-consent";
const EVENT = "cookie-consent-change";

export function readConsent(): Consent | null {
  const value = localStorage.getItem(KEY);
  return value === "accepted" || value === "rejected" ? value : null;
}

export function writeConsent(value: Consent | null): void {
  if (value === null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, value);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeConsent(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const GA_ID_RE = /^G-[A-Z0-9]{4,16}$/;

/** Loads GA4 once. Called only after the visitor accepted cookies. */
export function loadAnalytics(gaId: string): void {
  if (!GA_ID_RE.test(gaId)) return;
  if (document.getElementById("ga4-script")) return;
  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
  document.head.appendChild(script);
  const w = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer ?? [];
  const dataLayer = w.dataLayer;
  w.gtag =
    w.gtag ??
    function gtag() {
      // gtag.js requires the native Arguments object rather than a rest-parameter array.
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
  w.gtag("js", new Date());
  w.gtag("config", gaId, { anonymize_ip: true });
}
