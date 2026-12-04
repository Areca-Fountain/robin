"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { CodeBlock, StepCard } from "@/components/dashboard/ai-ui";

const linkClass = "font-medium text-robin-blue underline underline-offset-2 hover:text-robin-navy";

const TIPS = [
  "Each key may make 60 calls per minute. Answers include X-RateLimit-Remaining.",
  "Issuing needs a verified company. Free plan: 5 letters. Premium: unlimited.",
  "Keep the PDF Robin returns. Those exact bytes are what the blockchain proves.",
  "Never put a key in website code that visitors can read. Call Robin from your server.",
];

export default function QuickStartPanel() {
  // Shows this site's real address in the examples (and a placeholder while the page loads)
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://YOUR-ROBIN-DOMAIN"
  );

  return (
    <div className="space-y-6">
      <p className="vf-fade text-sm text-slate-600">
        The full reference is on the{" "}
        <Link href="/developers" className={linkClass}>
          developer docs
        </Link>{" "}
        page, and an OpenAPI file for Postman is at{" "}
        <a href="/api/v1/openapi.json" target="_blank" rel="noreferrer" className={linkClass}>
          /api/v1/openapi.json
        </a>
        .
      </p>

      <StepCard
        n={1}
        title="Create a key"
        description='Open the API Keys tab, name a key (for example "HR system") and copy it. It is shown only once.'
        delay={60}
      >
        <p className="text-sm text-slate-600">Keys start with <code className="rounded bg-robin-blue/10 px-1.5 py-0.5 text-xs text-robin-navy">rbn_</code>.</p>
      </StepCard>

      <StepCard n={2} title="Test the key" delay={120}>
        <div className="space-y-3">
          <CodeBlock title="Terminal">{`curl ${origin}/api/v1/me \\
  -H "Authorization: Bearer rbn_YOUR_KEY"`}</CodeBlock>
          <p className="text-xs text-slate-500">
            You should see your company name. Or paste the key into the Playground tab and press Send.
          </p>
        </div>
      </StepCard>

      <StepCard n={3} title="Find your format id" delay={180}>
        <div className="space-y-3">
          <CodeBlock title="Terminal">{`curl ${origin}/api/v1/formats \\
  -H "Authorization: Bearer rbn_YOUR_KEY"`}</CodeBlock>
          <p className="text-xs text-slate-500">
            Formats are created in <strong>Manage Formats</strong>. Copy the <code>id</code> of one.
          </p>
        </div>
      </StepCard>

      <StepCard
        n={4}
        title="Issue a letter (three calls)"
        description="Robin never holds your wallet key, so issuing has a step where your own server signs."
        delay={240}
      >
        <div className="space-y-4 text-sm text-slate-700">
          <ol className="space-y-2.5">
            {[
              <>
                <code className="rounded bg-robin-blue/10 px-1.5 py-0.5 text-xs text-robin-navy">POST /api/v1/letters</code>: Robin makes the PDF and returns an unsigned transaction.
              </>,
              <>Your server signs it with the company wallet and submits it to Cardano.</>,
              <>
                <code className="rounded bg-robin-blue/10 px-1.5 py-0.5 text-xs text-robin-navy">POST /api/v1/letters/&#123;id&#125;/confirm</code> with the transaction hash. Done: the letter is verifiable.
              </>,
            ].map((item, i) => (
              <li key={i} className="vf-row flex gap-3" style={{ "--i": i + 3 } as React.CSSProperties}>
                <span className="ai-num size-6! text-xs!">{i + 1}</span>
                <span className="pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
          <p>
            The signing step is already written for you in <code>examples/robin-client.mjs</code> (Node.js). Run{" "}
            <code>examples/issue-and-revoke.mjs</code> to try the whole flow on Preprod.
          </p>
          <CodeBlock title="Node.js">{`import { RobinClient } from "./robin-client.mjs";
const robin = new RobinClient({ url: "${origin}", key: process.env.ROBIN_KEY });
const { letter, pdf } = await robin.issueLetter({ formatId, employeeName: "A. Silva",
  position: "Engineer", startDate: "2024-01-15", stillEmployed: true }, wallet);`}</CodeBlock>
        </div>
      </StepCard>

      <section className="ai-card anim-rise p-5 sm:p-6" style={{ "--delay": "300ms" } as React.CSSProperties}>
        <h2 className="text-lg font-semibold text-robin-navy">Good to know</h2>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
          {TIPS.map((t, i) => (
            <li key={t} className="vf-row flex items-start gap-3" style={{ "--i": i + 5 } as React.CSSProperties}>
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="size-3" strokeWidth={3} aria-hidden />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
