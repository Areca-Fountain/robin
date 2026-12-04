"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CreditCard, Crown, Gauge, Infinity as InfinityIcon, Sparkles } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { openPayHereCheckout, type PayHerePaymentObject } from "@/lib/payhere-client";
import { Button } from "@/components/ui/button";
import { Notice, PageHero, QuotaBar, StatusPill, Thinking } from "@/components/dashboard/ai-ui";
import { SettingsSection } from "@/components/dashboard/settings-ui";

function FeatureList({ items, gold = false }: { items: React.ReactNode[]; gold?: boolean }) {
  return (
    <ul className="space-y-2.5 text-sm text-slate-700">
      {items.map((item, i) => (
        <li key={i} className="vf-row flex items-start gap-3" style={{ "--i": i + 2 } as React.CSSProperties}>
          <span
            className={
              gold
                ? "gold-check mt-0.5"
                : "mt-0.5 grid size-[1.3rem] shrink-0 place-items-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-white"
            }
          >
            <Check className="size-3" strokeWidth={3.5} aria-hidden />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function CompanySubscriptionPage() {
  const { me, authFetch, refresh } = useCompany();
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("payment");
  const orderId = searchParams.get("order_id");

  const [upgrading, setUpgrading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(() =>
    paymentStatus === "cancelled"
      ? "PayHere payment was cancelled. You are still on the Free Plan."
      : ""
  );

  useEffect(() => {
    if (paymentStatus !== "success" || !orderId) return;

    let active = true;
    async function confirmPayment() {
      try {
        const res = await authFetch("/api/payhere/confirm-client", {
          orderId,
          accountType: "company",
        });
        if (!active) return;
        if (res.ok) {
          setMessage(
            "Payment completed via PayHere! Your company is now on the Premium Plan ($10/month) with unlimited service letters."
          );
          await refresh();
        }
      } catch {
        // Ignore if already confirmed
      }
    }

    void confirmPayment();
    return () => {
      active = false;
    };
  }, [paymentStatus, orderId, authFetch, refresh]);

  if (!me) return null;

  const isPremium = me.company.subscriptionPlan === "Premium";
  const limit = me.company.freeLetterLimit || 5;

  const handlePayHereUpgrade = async () => {
    setError("");
    setMessage("");
    setUpgrading(true);

    try {
      const res = await authFetch("/api/payhere/checkout", {
        accountType: "company",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not start PayHere checkout.");
      }

      await openPayHereCheckout(data.payment as PayHerePaymentObject, {
        onCompleted: async (completedOrderId) => {
          try {
            const confirmRes = await authFetch("/api/payhere/confirm-client", {
              orderId: completedOrderId,
              accountType: "company",
            });
            if (confirmRes.ok) {
              setMessage(
                "Payment completed via PayHere! Your company is now on the Premium Plan ($10/month) with unlimited service letters."
              );
              await refresh();
            } else {
              const errData = await confirmRes.json().catch(() => ({}));
              setError(errData.error ?? "Payment received, but could not update plan.");
            }
          } catch {
            setError("Could not confirm payment with server.");
          } finally {
            setUpgrading(false);
          }
        },
        onDismissed: () => {
          setUpgrading(false);
          setError("PayHere checkout window was closed before completing payment.");
        },
        onError: (errMsg) => {
          setUpgrading(false);
          setError(`PayHere error: ${errMsg}`);
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "PayHere checkout failed.");
      setUpgrading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHero
        icon={CreditCard}
        title="Subscription & Plan"
        subtitle="Manage your company's Robin plan and issue capacity."
      />

      {message && <Notice tone="ok">{message}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      <SettingsSection
        icon={Gauge}
        title="Current Usage"
        badge={<StatusPill tone="ok">{me.company.subscriptionPlan} plan</StatusPill>}
        delay={90}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Service Letters Issued:{" "}
            <strong className="text-robin-navy">
              {me.stats.letters} / {isPremium ? "Unlimited" : limit}
            </strong>
          </p>
          {isPremium ? (
            <div className="h-2 overflow-hidden rounded-full bg-amber-100">
              <div className="db-bar gold-bar h-full w-full rounded-full" />
            </div>
          ) : (
            <QuotaBar used={me.stats.letters} limit={limit} />
          )}
        </div>
      </SettingsSection>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* ---------------- Free ---------------- */}
        <section
          className={`ai-card anim-rise relative flex flex-col p-6 ${!isPremium ? "ring-2 ring-robin-blue/60" : ""}`}
          style={{ "--delay": "180ms" } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-robin-navy">Free Plan</h2>
            {!isPremium && <StatusPill tone="ok">Current Plan</StatusPill>}
          </div>
          <div className="pt-3 text-4xl font-bold tracking-tight text-robin-navy">
            $0 <span className="text-sm font-normal text-slate-500">/ month</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Ideal for small teams getting started</p>
          <div className="mt-5 flex-1">
            <FeatureList
              items={[
                <>Issue up to <strong>{limit} service letters</strong></>,
                <>Cardano blockchain verification &amp; QR codes</>,
                <>Custom letter formats &amp; bulk Excel templates</>,
              ]}
            />
          </div>
          <Button type="button" variant="outline" className="mt-6 h-11 w-full rounded-full border-robin-navy/20 text-robin-navy" disabled>
            {!isPremium ? "Active Plan" : "Included"}
          </Button>
        </section>

        {/* ---------------- Premium (gold) ---------------- */}
        <section
          className="gold-glow anim-rise relative flex flex-col p-6"
          style={{ "--delay": "260ms" } as React.CSSProperties}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
            <span className="gold-aura" />
            <span className="gold-spark" style={{ top: "14%", right: "10%", "--d": "0s" } as React.CSSProperties} />
            <span className="gold-spark" style={{ top: "46%", right: "5%", width: 8, height: 8, "--d": "1.2s" } as React.CSSProperties} />
            <span className="gold-spark" style={{ bottom: "20%", left: "7%", width: 9, height: 9, "--d": "2.1s" } as React.CSSProperties} />
            <span className="gold-spark" style={{ top: "9%", left: "46%", width: 7, height: 7, "--d": "0.7s" } as React.CSSProperties} />
          </div>

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="gold-medal" aria-hidden>
                <Crown className="size-6" />
              </span>
              <h2 className="gold-text text-xl font-extrabold">Premium Plan</h2>
            </div>
            {isPremium ? (
              <span className="gold-badge">
                <Sparkles className="size-3.5" aria-hidden />
                Current Plan
              </span>
            ) : (
              <span className="gold-badge">Best value</span>
            )}
          </div>

          <div className="relative pt-3 text-4xl font-bold tracking-tight">
            <span className="gold-text">$10</span>{" "}
            <span className="text-sm font-normal text-amber-900/70">/ month</span>
          </div>
          <p className="relative mt-1 flex items-center gap-1.5 text-sm text-amber-900/80">
            <InfinityIcon className="size-4" aria-hidden /> Unlimited service letter issuance
          </p>

          <div className="relative mt-5 flex-1">
            <FeatureList
              gold
              items={[
                <>Issue <strong>unlimited</strong> service letters</>,
                <>Bulk Excel upload &amp; batch Cardano recording</>,
                <>Team member role delegation &amp; revocation</>,
              ]}
            />
          </div>

          <Button
            type="button"
            className={`ai-cta gold-cta relative mt-6 w-full ${upgrading ? "ai-cta--busy" : ""}`}
            disabled={isPremium || upgrading || me.role === "team"}
            onClick={handlePayHereUpgrade}
          >
            {isPremium ? (
              <span className="inline-flex items-center gap-2">
                <Check className="size-4" strokeWidth={3} aria-hidden />
                Active Plan
              </span>
            ) : me.role === "team" ? (
              "Ask Company Owner to Upgrade"
            ) : upgrading ? (
              <Thinking text="Opening PayHere" />
            ) : (
              <span className="inline-flex items-center gap-2">
                <Crown className="size-4" aria-hidden />
                Upgrade with PayHere ($10/mo)
              </span>
            )}
          </Button>
        </section>
      </div>
    </div>
  );
}
