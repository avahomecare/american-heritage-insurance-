/**
 * Third-party request check for American Heritage Insurance Brokers.
 *
 * Requires a running site (dev server or `npm run preview:restart`):
 *   node scripts/third-party-requests.mjs --base http://127.0.0.1:8081 --screenshots /workspace/screenshots
 *
 * What it proves:
 *   (a) fresh load, no consent: no request leaves the site origin, on every route,
 *       including after typing into the contact and quote forms
 *   (b) after Reject: still none, including after full navigations and one in-app link
 *   (c) after Accept: still no third-party hosts. Accept only stores the choice.
 *   FormSubmit is recorded separately. The test aborts that POST so it is not delivered.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
function flag(name, fallback = "") {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  return args[index + 1] ?? fallback;
}

const base = flag("--base", "http://127.0.0.1:8081").replace(/\/$/, "");
const screenshotDir = flag("--screenshots", "");
const siteHost = new URL(base).host;

const routes = [
  "/",
  "/about",
  "/quote",
  "/quote/personal",
  "/quote/commercial",
  "/quote/thanks",
  "/contact",
  "/privacy",
  "/cookies",
  "/terms",
  "/coverage",
  "/commercial",
  "/transportation",
  "/trucks",
  "/clients",
  "/card",
  "/faq",
];

const failures = [];
function fail(message, detail) {
  failures.push({ message, detail });
  console.error("FAIL:", message);
  if (detail) console.error(JSON.stringify(detail, null, 2).slice(0, 4000));
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

function isThirdParty(url) {
  if (url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("about:")) return false;
  const host = hostOf(url);
  return Boolean(host) && host !== siteHost;
}

function summarize(events) {
  const hosts = [...new Set(events.map((event) => event.host))].sort();
  return {
    hosts,
    requests: events.map((event) => ({
      host: event.host,
      method: event.method,
      type: event.type,
      url: event.url.split("?")[0],
    })),
  };
}

function watch(page, bucket) {
  const onRequest = (request) => {
    const url = request.url();
    if (!isThirdParty(url)) return;
    bucket.push({
      url,
      host: hostOf(url),
      method: request.method(),
      type: request.resourceType(),
    });
  };
  page.on("request", onRequest);
  return () => page.off("request", onRequest);
}

async function newContext(browser, viewport) {
  const context = await browser.newContext({
    viewport,
    ignoreHTTPSErrors: true,
  });
  const formHits = [];
  await context.route(/formsubmit\.co/i, async (route) => {
    formHits.push({ url: route.request().url(), method: route.request().method() });
    await route.abort("blockedbyclient");
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => fail(`page error on ${page.url()}`, String(error)));
  return { context, page, formHits };
}

async function visit(page, route, bucket) {
  const stop = watch(page, bucket);
  const response = await page.goto(`${base}${route}`, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(800);
  stop();
  return { status: response?.status() ?? 0, url: page.url() };
}

async function typeInto(page, bucket) {
  const stop = watch(page, bucket);
  const fields = page.locator("input, textarea");
  const count = await fields.count();
  for (let i = 0; i < count; i += 1) {
    const field = fields.nth(i);
    const type = (await field.getAttribute("type")) || "";
    if (["checkbox", "radio", "hidden", "submit", "button"].includes(type)) continue;
    const visible = await field.isVisible().catch(() => false);
    if (!visible) continue;
    await field.evaluate((el) => {
      const proto =
        el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      setter?.call(el, "Taylor Morgan");
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  await page.waitForTimeout(400);
  stop();
}

function unexpected(events, allowed) {
  return events.filter((event) => !allowed.has(event.host));
}

const browser = await chromium.launch({
  headless: true,
  args: [
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-default-apps",
    "--disable-sync",
    "--metrics-recording-only",
    "--no-first-run",
  ],
});

const report = {
  base,
  capturedAt: new Date().toISOString(),
  fresh: [],
  afterReject: [],
  afterAccept: [],
  formSubmit: null,
  fonts: null,
  cookies: [],
};

try {
  // (a) no consent
  {
    const { context, page, formHits } = await newContext(browser, { width: 1280, height: 800 });
    for (const route of routes) {
      const bucket = [];
      const result = await visit(page, route, bucket);
      if (route === "/contact" || route === "/quote/personal") await typeInto(page, bucket);
      const googleFontLinks = await page.locator('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]').count();
      const iframes = await page.locator("iframe").count();
      const docCookie = await page.evaluate(() => document.cookie);
      if (result.status >= 400) fail(`${route} returned ${result.status}`);
      const markup = await page.content();
      if (markup.includes("grok-app-builder/extensions.js")) {
        fail(`${route} still includes the extensions script`);
      }
      if (googleFontLinks) fail(`${route} still links Google Fonts`, googleFontLinks);
      if (iframes) fail(`${route} has an iframe`, iframes);
      if (docCookie) report.cookies.push({ route, cookie: docCookie });
      const bad = unexpected(bucket, new Set());
      if (bad.length) fail(`third-party request before consent on ${route}`, summarize(bad));
      report.fresh.push({ route, status: result.status, finalUrl: result.url, hosts: summarize(bucket).hosts });
    }
    if (formHits.length) fail("FormSubmit ran before a submit", formHits);
    const home = `${base}/`;
    await page.goto(home, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    report.fonts = await page.evaluate(() => ({
      display: getComputedStyle(document.body).fontFamily,
      heading: getComputedStyle(document.querySelector("h1")).fontFamily,
      playfair: document.fonts.check('500 32px "Playfair Display"'),
      outfit: document.fonts.check('400 18px Outfit'),
    }));
    if (!report.fonts.playfair) fail("Playfair Display did not load from the site", report.fonts);
    if (!report.fonts.outfit) fail("Outfit did not load from the site", report.fonts);
    await context.close();
  }

  // (b) reject, then navigate
  {
    const { context, page, formHits } = await newContext(browser, { width: 1280, height: 800 });
    const duringChoice = [];
    const stop = watch(page, duringChoice);
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 45000 });
    const reject = page.getByRole("button", { name: "Reject", exact: true });
    const accept = page.getByRole("button", { name: "Accept", exact: true });
    await reject.waitFor({ timeout: 15000 });
    const rejectBox = await reject.boundingBox();
    const acceptBox = await accept.boundingBox();
    if (!rejectBox || !acceptBox) fail("choice buttons have no box");
    else if (Math.abs(rejectBox.width - acceptBox.width) > 2 || Math.abs(rejectBox.height - acceptBox.height) > 2) {
      fail("Reject and Accept are not the same size", { rejectBox, acceptBox });
    }
    await reject.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(600);
    stop();
    if (unexpected(duringChoice, new Set()).length) {
      fail("third-party request while rejecting", summarize(duringChoice));
    }
    const stored = await page.evaluate(() => localStorage.getItem("ahib-cookie-consent"));
    if (stored !== "rejected") fail("Reject did not store the choice", stored);

    for (const route of routes) {
      const bucket = [];
      const result = await visit(page, route, bucket);
      if (unexpected(bucket, new Set()).length) {
        fail(`third-party request after Reject on ${route}`, summarize(bucket));
      }
      report.afterReject.push({ route, status: result.status, hosts: summarize(bucket).hosts });
    }

    const clientNav = [];
    const stopNav = watch(page, clientNav);
    await page.goto(`${base}/`, { waitUntil: "load" });
    await page.getByRole("link", { name: "About", exact: true }).first().click();
    await page.waitForURL(/\/about$/);
    await page.waitForTimeout(800);
    stopNav();
    if (unexpected(clientNav, new Set()).length) {
      fail("third-party request on in-app navigation after Reject", summarize(clientNav));
    }
    if (formHits.length) fail("FormSubmit ran after Reject without a submit", formHits);
    await context.close();
  }

  // (c) accept
  {
    const { context, page } = await newContext(browser, { width: 1280, height: 800 });
    const bucket = [];
    const stop = watch(page, bucket);
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 45000 });
    const beforeClick = bucket.length;
    await page.getByRole("button", { name: "Accept", exact: true }).click();
    await page.waitForTimeout(1000);
    for (const route of routes) {
      if (route === "/") continue;
      await page.goto(`${base}${route}`, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(800);
    }
    stop();
    const bad = unexpected(bucket, new Set());
    if (bad.length) fail("third-party request after Accept", summarize(bad));
    const hosts = new Set(bucket.map((event) => event.host));
    const before = bucket.slice(0, beforeClick);
    if (before.length) fail("third-party request before the Accept click", summarize(before));
    const markup = await page.content();
    if (markup.includes("grok-app-builder/extensions.js")) {
      fail("extensions script present after Accept");
    }
    report.afterAccept = {
      hosts: [...hosts].sort(),
      beforeClick: summarize(before).hosts,
      requests: summarize(bucket).requests,
    };
    await context.close();
  }

  // FormSubmit, only when the visitor submits, and still blocked from delivery
  {
    const { context, page, formHits } = await newContext(browser, { width: 1280, height: 800 });
    const bucket = [];
    const stop = watch(page, bucket);
    await page.goto(`${base}/contact`, { waitUntil: "load", timeout: 45000 });
    await page.getByRole("button", { name: "Reject", exact: true }).click();
    await page.waitForTimeout(300);
    const beforeSubmit = () => bucket.length;
    const marked = beforeSubmit();
    await page.locator('input[name="name"]').fill("Taylor Morgan");
    await page.locator('input[name="phone"]').fill("7205550100");
    await page.locator('input[name="email"]').fill("taylor.morgan@example.com");
    await page.locator('textarea[name="message"]').fill("Consent test. Do not act on this message.");
    await page.waitForTimeout(400);
    if (formHits.length) fail("FormSubmit ran while typing", formHits);
    if (bucket.length !== marked && unexpected(bucket.slice(marked), new Set()).length) {
      fail("third-party request while typing into the contact form", summarize(bucket.slice(marked)));
    }
    await page.getByRole("button", { name: "Send message" }).click();
    await page.waitForTimeout(1000);
    stop();
    if (formHits.length !== 1 || formHits[0].method !== "POST") {
      fail("expected one FormSubmit POST on submit", formHits);
    } else if (!formHits[0].url.includes("formsubmit.co")) {
      fail("submit did not target FormSubmit", formHits);
    }
    const others = bucket.filter((event) => event.host !== "formsubmit.co");
    if (unexpected(others, new Set()).length) {
      fail("submit triggered a third party other than FormSubmit", summarize(others));
    }
    report.formSubmit = {
      note: "POST was aborted in the test so the office inbox did not receive it.",
      hits: formHits,
      hosts: summarize(bucket).hosts,
    };
    await context.close();
  }

  if (screenshotDir) {
    mkdirSync(screenshotDir, { recursive: true });
    const desktop = await newContext(browser, { width: 1280, height: 800 });
    await desktop.page.goto(`${base}/`, { waitUntil: "load" });
    await desktop.page.getByRole("dialog").waitFor();
    await desktop.page.screenshot({ path: `${screenshotDir}/cookie-banner-desktop.png` });
    await desktop.context.close();

    const mobile = await newContext(browser, { width: 390, height: 844 });
    await mobile.page.goto(`${base}/`, { waitUntil: "load" });
    await mobile.page.getByRole("dialog").waitFor();
    const overflow = await mobile.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    if (overflow) fail("mobile home overflows horizontally");
    await mobile.page.screenshot({ path: `${screenshotDir}/cookie-banner-mobile.png` });
    await mobile.context.close();

    const footer = await newContext(browser, { width: 1280, height: 800 });
    await footer.page.goto(`${base}/`, { waitUntil: "load" });
    await footer.page.getByRole("button", { name: "Reject", exact: true }).click();
    await footer.page.waitForTimeout(300);
    const footerEl = footer.page.locator("footer");
    await footerEl.scrollIntoViewIfNeeded();
    await footerEl.screenshot({ path: `${screenshotDir}/footer-cookie-settings.png` });
    await footer.page.getByRole("button", { name: "Cookie settings" }).click();
    await footer.page.getByRole("dialog").waitFor();
    const reopened = await footer.page.evaluate(() => localStorage.getItem("ahib-cookie-consent"));
    if (reopened !== "rejected") fail("cookie settings lost the stored choice", reopened);
    await footer.context.close();

    const policy = await newContext(browser, { width: 1280, height: 900 });
    await policy.page.addInitScript(() => localStorage.setItem("ahib-cookie-consent", "rejected"));
    await policy.page.goto(`${base}/cookies`, { waitUntil: "load" });
    await policy.page.getByRole("heading", { name: "Cookie policy" }).waitFor();
    await policy.page.screenshot({ path: `${screenshotDir}/cookie-policy.png`, fullPage: true });
    await policy.context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ ok: failures.length === 0, failures, report }, null, 2));
if (failures.length) process.exit(1);
