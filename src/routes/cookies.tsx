import { createFileRoute } from "@tanstack/react-router";
import { CookieSettingsButton } from "@/components/cookie-consent";
import { FadedAside } from "@/components/faded-aside";
import { PageShell } from "@/components/page-shell";
import { CONSENT_STORAGE_KEY } from "@/lib/cookie-consent";
import { office } from "@/lib/content";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie policy · American Heritage Insurance Brokers, Inc." },
      {
        name: "description",
        content: "What this website stores on your device and which other sites it contacts.",
      },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <PageShell>
      <article className="relative overflow-hidden">
        <FadedAside src="/hero-building.jpg" />
        <div className="relative mx-auto max-w-3xl px-5 py-12 md:py-16">
          <p className="text-xs tracking-widest uppercase text-gold">Cookies</p>
          <h1 className="mt-3 text-4xl text-ink">Cookie policy</h1>
          <div className="mt-8 space-y-4 text-base leading-relaxed text-ink-soft">
            <p>
              This page describes what this website stores and which other sites it contacts. It
              matches how the site works today.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Essential storage</h2>
            <p>
              The site stores one value in local storage on your device, under the key{" "}
              <span className="text-ink">{CONSENT_STORAGE_KEY}</span>. The value is either accepted
              or rejected. It records the choice you make on the cookie banner. It stays on this
              device and is not sent to an advertising network. The banner cannot remember a choice
              without it, so the value is kept even if you reject optional content. The site does
              not set an HTTP cookie for that choice.
            </p>
            <p>
              Change the choice with{" "}
              <CookieSettingsButton className="inline bg-transparent p-0 text-gold underline-offset-4 hover:underline" />{" "}
              in the footer of any page, or clear site data for this website in your browser. A new
              choice takes effect on the next view of the page.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Optional third-party content</h2>
            <p>
              Until you choose Accept, the site does not load optional scripts from other companies.
              If you choose Reject, it still does not load them.
            </p>
            <p>
              If you choose Accept, the site may load a script from grok.com
              (grok-app-builder/extensions.js). That script can show a small platform credit. When
              this site has a project id, the script may also ask app-builder-deployer.grok.com
              whether that credit should appear. It is not an advertising pixel. If you switch to
              Reject, the script is not loaded the next time a page opens.
            </p>
            <p>
              The site does not use Google Analytics, Google Tag Manager, advertising pixels, or
              Vercel Analytics or Speed Insights.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Fonts</h2>
            <p>
              Type is served from this website's own files (Outfit and Playfair Display). Pages do
              not request fonts from Google.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Maps</h2>
            <p>
              The contact page does not embed a map. Address links, including “Open in Google Maps,”
              open Google Maps only if you click them. That visit is then between you and Google.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Forms</h2>
            <p>
              The contact form and the quote forms send what you entered only when you press the
              send button. The browser posts that message to FormSubmit (formsubmit.co), which emails
              it to {office.email}. FormSubmit receives the contents of that submission: the name,
              phone, email, and message or quote details you provided, and, on a quote, your choices
              about using the information and about calls and SMS. No FormSubmit script and no
              captcha load with the page. Choosing Reject on the cookie banner does not block a
              message you choose to send. Do not put a Social Security number, a full bank account,
              or a medical history in the form.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Calls and text messages</h2>
            <p>
              On a quote request, the phone box is optional. If you check it, you agree to receive
              calls and SMS messages about your quote. Message and data rates may apply. Reply STOP
              to opt out. Consent is not a condition of purchase.
            </p>
            <h2 className="pt-4 text-2xl text-ink">Questions</h2>
            <p>
              Email {office.email} or call {office.phoneDisplay}.
            </p>
          </div>
        </div>
      </article>
    </PageShell>
  );
}
