"use client";

import { useState } from "react";
import { BadgeCheck, Check, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Notice, PageHero, StatusPill, Thinking } from "@/components/dashboard/ai-ui";
import { SettingsSection } from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";

type StepState = "done" | "active" | "todo" | "bad";

/** Horizontal (stacked on mobile) progress track: Submitted > Under review > Decision. */
function VerificationTrack({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="vf-fade grid grid-cols-1 gap-4 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4 sm:grid-cols-3 sm:gap-2 sm:p-5">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <li
            key={s.label}
            className="vf-row relative flex items-center gap-3 sm:flex-col sm:text-center"
            style={{ "--i": i } as React.CSSProperties}
            aria-current={s.state === "active" ? "step" : undefined}
          >
            {!last && (
              <span
                aria-hidden
                className="absolute left-[calc(50%+1.5rem)] right-[calc(-50%+1.5rem)] top-[0.95rem] hidden h-0.5 bg-robin-navy/15 sm:block"
              >
                <span
                  className={cn(
                    "ai-rail block h-full w-full origin-left",
                    s.state === "done" ? "bg-emerald-500" : "bg-transparent",
                  )}
                  style={{ transform: `scaleX(${s.state === "done" ? 1 : 0})` }}
                />
              </span>
            )}
            <span className="relative grid size-[1.9rem] shrink-0 place-items-center">
              {s.state === "active" && <span className="vf-halo absolute inset-0 rounded-full" aria-hidden />}
              {s.state === "done" ? (
                <span className="vf-check-pop grid size-full place-items-center rounded-full bg-emerald-500 text-white">
                  <Check className="size-4" strokeWidth={3} />
                </span>
              ) : s.state === "bad" ? (
                <span className="vf-check-pop grid size-full place-items-center rounded-full bg-red-500 text-white">
                  <X className="size-4" strokeWidth={3} />
                </span>
              ) : s.state === "active" ? (
                <span className="size-full animate-spin rounded-full border-[3px] border-robin-blue/25 border-t-robin-blue" />
              ) : (
                <span className="size-full rounded-full border-2 border-robin-navy/20 bg-white" />
              )}
            </span>
            <span
              className={cn(
                "text-sm transition-colors duration-300",
                s.state === "done" && "text-emerald-700",
                s.state === "active" && "font-semibold text-robin-navy",
                s.state === "todo" && "text-slate-400",
                s.state === "bad" && "font-semibold text-red-600",
              )}
            >
              {s.label}
              {s.state === "active" && <span className="vf-dots" aria-hidden />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function VerificationPage() {
  const { me, refresh } = useCompany();
  const [checking, setChecking] = useState(false);
  if (!me) return null;

  const { status, verified } = me.company;
  const rejected = !verified && status === "Rejected";

  async function handleRefresh() {
    setChecking(true);
    await refresh();
    setChecking(false);
  }

  const steps: { label: string; state: StepState }[] = [
    { label: "Application submitted", state: "done" },
    { label: "Robin team review", state: verified || rejected ? "done" : "active" },
    { label: verified ? "Verified" : rejected ? "Not approved" : "Decision", state: verified ? "done" : rejected ? "bad" : "todo" },
  ];

  return (
    <div className="space-y-6">
      <PageHero
        icon={BadgeCheck}
        title="Account Verification"
        subtitle="Robin's team checks your business registration and documents."
      />

      <SettingsSection
        icon={ShieldCheck}
        title={`Status of ${me.company.name}`}
        description="Anyone who scans one of your letters sees this status next to your company name."
        tone={verified ? "blue" : rejected ? "danger" : "warn"}
        badge={<StatusPill tone={verified ? "ok" : rejected ? "bad" : "wait"}>{verified ? "Verified" : "Not verified"}</StatusPill>}
        delay={90}
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            Application status: <span className="font-semibold text-robin-navy">{status}</span>
          </p>

          <VerificationTrack steps={steps} />

          {verified ? (
            <Notice tone="ok">
              Your company is verified. Scanners will see a green &quot;Verified&quot; label.
            </Notice>
          ) : rejected ? (
            <Notice tone="error">
              Your application was not approved. Contact Robin&apos;s team to resubmit your documents.
            </Notice>
          ) : (
            <Notice tone="warn">
              Your application is pending. You can already issue letters, but scanners will see
              &quot;Not verified&quot; until Robin&apos;s team approves it.
            </Notice>
          )}

          <Button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={checking}
            className={`ai-cta ai-cta--sm px-6 ${checking ? "ai-cta--busy" : ""}`}
          >
            {checking ? (
              <Thinking text="Checking" />
            ) : (
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="size-4" aria-hidden />
                Refresh status
              </span>
            )}
          </Button>
        </div>
      </SettingsSection>
    </div>
  );
}
