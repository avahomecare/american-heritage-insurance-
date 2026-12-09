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
    // If storage is blocked, the banner can still be used for this view.
  }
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
