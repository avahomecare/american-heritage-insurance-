import { createFileRoute, Link } from "@tanstack/react-router";
import { FadedAside } from "@/components/faded-aside";
import { PageShell } from "@/components/page-shell";
import { office } from "@/lib/content";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy · American Heritage Insurance Brokers, Inc." },
      {
        name: "description",
        content: "How this website handles a quote request, a cookie choice, and optional third-party content.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PageShell>
      <article className="relative overflow-hidden">
        <FadedAside src="/hero-building.jpg" />
        <div className="relative mx-auto max-w-3xl px-5 py-12 md:py-16">
        <p className="text-xs tracking-widest uppercase text-gold">Privacy</p>
        <h1 className="mt-3 text-4xl text-ink">Privacy policy</h1>
        <div className="mt-8 space-y-4 text-base leading-relaxed text-ink-soft">
          <p>
            American Heritage Insurance Brokers, Inc. uses this site to take quote requests and to
            publish office information. We do not sell the details you type into the form.
          </p>
          <p>
            A quote request — your name, phone, email, and the description of the risk — is emailed
            to {office.email}. Delivery uses FormSubmit, which processes that message so it can
            reach the office. Do not put a Social Security number, a full bank account, or a
            medical history in the form.
          </p>
          <p>
            If you become a client, the carrier application is a separate form. That application
            is governed by the carrier’s privacy notice and by Colorado insurance privacy rules,
            not only by this page.
          </p>
          <p>
            To ask what we have from a web request, email {office.email} or call {office.phoneDisplay}.
          </p>
          <p>
            On a quote request, the phone box is optional. If you check it, you agree to receive calls
            and SMS messages about your quote. Message and data rates may apply. Reply STOP to opt out.
            Consent is not a condition of purchase.
          </p>
          <p>
            This site stores your cookie choice in this browser (local storage, not an advertising
            cookie). Accept and Reject only record that choice. The site does not load third-party
            analytics or advertising. Details are on the{" "}
            <Link to="/cookies" className="text-gold underline-offset-4 hover:underline">
              Cookie policy
            </Link>
            . The Cookie settings link in the footer lets you change the choice.
          </p>
        </div>
        </div>
      </article>
    </PageShell>
  );
}
