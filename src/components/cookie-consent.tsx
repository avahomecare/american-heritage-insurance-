import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  activateConsentScripts,
  consumeCookieSettingsRequest,
  onCookieSettingsRequest,
  readConsentChoice,
  requestCookieSettings,
  writeConsentChoice,
  type ConsentChoice,
} from "@/lib/cookie-consent";

const choiceButton =
  "inline-flex min-h-11 w-full items-center justify-center border border-navy bg-paper px-5 text-sm font-medium text-navy hover:bg-gold-soft";

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => requestCookieSettings()}>
      Cookie settings
    </button>
  );
}

export function CookieConsent() {
  const titleId = useId();
  const textId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const stored = readConsentChoice();
    const reopen = consumeCookieSettingsRequest();
    setChoice(stored);
    setOpen(stored === null || reopen);
    if (stored === "accepted") activateConsentScripts();
    setReady(true);
    return onCookieSettingsRequest(() => setOpen(true));
  }, []);

  useEffect(() => {
    if (!open) {
      document.body.style.paddingBottom = "";
      return;
    }
    const node = dialogRef.current;
    if (!node) return;
    const apply = () => {
      document.body.style.paddingBottom = `${node.offsetHeight}px`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    node.focus();
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, [open]);

  function choose(next: ConsentChoice) {
    const previous = readConsentChoice();
    writeConsentChoice(next);
    setChoice(next);
    if (previous && previous !== next) {
      window.location.reload();
      return;
    }
    if (next === "accepted") activateConsentScripts();
    setStatus(next === "accepted" ? "Optional content allowed." : "Optional content blocked.");
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && choice) {
      event.preventDefault();
      setOpen(false);
    }
  }

  if (!ready || !open) {
    return <p className="sr-only" aria-live="polite">{status}</p>;
  }

  const current =
    choice === "accepted" ? "Accept" : choice === "rejected" ? "Reject" : null;

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        aria-describedby={textId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-gold bg-cream text-ink shadow-[0_-8px_24px_rgba(28,36,48,0.08)] outline-none"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 sm:max-w-3xl">
            <h2 id={titleId} className="font-display text-xl text-ink">
              Cookies on this site
            </h2>
            <p id={textId} className="mt-2 text-sm leading-relaxed text-ink-soft">
              We save your choice in this browser. Optional third-party content stays off until you
              accept. Quote and contact forms send what you submit only when you press send.
              {current ? ` Current choice: ${current}.` : ""}{" "}
              <Link to="/cookies" className="text-gold underline-offset-4 hover:underline">
                Cookie policy
              </Link>
              {" · "}
              <Link to="/privacy" className="text-gold underline-offset-4 hover:underline">
                Privacy
              </Link>
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:w-72 sm:shrink-0" role="group" aria-label="Cookie choice">
            <button type="button" className={choiceButton} onClick={() => choose("rejected")}>
              Reject
            </button>
            <button type="button" className={choiceButton} onClick={() => choose("accepted")}>
              Accept
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
