export const CONSENT_STORAGE_KEY = "ahib-cookie-consent";

export type ConsentChoice = "accepted" | "rejected";

const OPEN_EVENT = "ahib-open-cookie-settings";

let openRequested = false;

export function readConsentChoice(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

export function writeConsentChoice(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // If storage is blocked, optional scripts stay off unless this page already accepted.
  }
}

/** Promote consent-blocked script tags after the visitor accepts. */
export function activateConsentScripts() {
  const nodes = document.querySelectorAll<HTMLScriptElement>(
    'script[type="text/plain"][data-consent="non-essential"][data-src]',
  );
  nodes.forEach((node) => {
    if (node.dataset.activated === "1") return;
    const src = node.dataset.src;
    if (!src) return;
    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    if (node.dataset.projectId) script.dataset.projectId = node.dataset.projectId;
    node.dataset.activated = "1";
    document.head.appendChild(script);
  });
}

export function requestCookieSettings() {
  openRequested = true;
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function consumeCookieSettingsRequest() {
  const pending = openRequested;
  openRequested = false;
  return pending;
}

export function onCookieSettingsRequest(handler: () => void) {
  const listener = () => {
    openRequested = false;
    handler();
  };
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
