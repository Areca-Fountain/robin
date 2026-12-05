"use client";

import { useState, type CSSProperties } from "react";
import { Check, CreditCard, Crown, Gauge, Infinity as InfinityIcon, Sparkles, TriangleAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { openPayHereCheckout, type PayHerePaymentObject } from "@/lib/payhere-client";
import { Button } from "@/components/ui/button";
import { AI_OUTLINE, PageHero, QuotaBar, StatusPill, Thinking } from "@/components/dashboard/ai-ui";
import { Modal, SettingsSection } from "@/components/dashboard/settings-ui";
import { FREE_LIMIT, type RegistrarCtx } from "@/components/registrar/types";
import { cn } from "@/lib/utils";

function FeatureList({ items, gold = false }: { items: React.ReactNode[]; gold?: boolean }) {
  return (
    <ul className="space-y-2.5 text-sm text-slate-700">
      {items.map((item, i) => (
        <li key={i} className="vf-row flex items-start gap-3" style={{ "--i": i + 2 } as CSSProperties}>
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

export default function ManageSubscription({ ctx }: { ctx: RegistrarCtx }) {
  const { user, profile, setProfile, applications, reloadProfile, notify } = ctx;

  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [cancellingPlan, setCancellingPlan] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const isPremium = profile.subscription_plan === "Premium";
  const used = applications.length;

  async function handleUpgradeViaPayHere() {
    setUpdatingPlan(true);
    notify(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Session expired. Please sign in again.");

      const res = await fetch("/api/payhere/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountType: "registrar",
          phone: profile.contact_number || "0770000000",
          address: profile.private_address || "Colombo",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start PayHere checkout.");

      await openPayHereCheckout(data.payment as PayHerePaymentObject, {
        onCompleted: async (completedOrderId) => {
          try {
            const confirmRes = await fetch("/api/payhere/confirm-client", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ orderId: completedOrderId, accountType: "registrar" }),
            });
            if (confirmRes.ok) {
              notify({ type: "success", text: "PayHere payment confirmed! Upgraded to Premium Plan ($10/month) — Unlimited company submissions unlocked!" });
              await reloadProfile();
            } else {
              notify({ type: "error", text: "Payment received, but failed to update plan status." });
            }
          } finally {
            setUpdatingPlan(false);
          }
        },
        onDismissed: () => {
          setUpdatingPlan(false);
          notify({ type: "error", text: "PayHere checkout window was closed before completing payment." });
        },
        onError: (errMsg) => {
          setUpdatingPlan(false);
          notify({ type: "error", text: `PayHere error: ${errMsg}` });
        },
      });
    } catch (err: unknown) {
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to start PayHere payment" });
      setUpdatingPlan(false);
    }
  }

  async function handleCancelSubscription() {
    setCancellingPlan(true);
    notify(null);

    try {
      const { error } = await supabase.from("registrar_profiles").upsert(
        {
          user_id: user.id,
          email: user.email || profile.email || "",
          username: profile.username || null,
          registrar_type: profile.registrar_type,
          full_name: profile.full_name,
          private_address: profile.private_address,
          contact_number: profile.contact_number,
          nic_or_br_number: profile.nic_or_br_number,
          verification_doc_url: profile.verification_doc_url,
          verification_status: profile.verification_status,
          subscription_plan: "Free",
          subscription_status: "Cancelled",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) throw error;

      setProfile((prev) => ({ ...prev, subscription_plan: "Free", subscription_status: "Cancelled" }));
      setShowCancelModal(false);
      notify({ type: "success", text: "Your Premium Plan subscription has been cancelled. Your account has been switched back to the Free Plan (up to 5 company registrations)." });
    } catch (err: unknown) {
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to cancel subscription" });
    } finally {
      setCancellingPlan(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={CreditCard}
        title="Manage Subscription"
        subtitle="Choose how many companies you can register on Robin."
      />

      <SettingsSection
        icon={Gauge}
        title="Subscription Usage"
        badge={<StatusPill tone="ok">{profile.subscription_plan} plan</StatusPill>}
        delay={90}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Company registrations used:{" "}
            <strong className="text-robin-navy">
              {used} / {isPremium ? "Unlimited" : FREE_LIMIT}
            </strong>
          </p>
          {isPremium ? (
            <div className="h-2 overflow-hidden rounded-full bg-amber-100">
              <div className="db-bar gold-bar h-full w-full rounded-full" />
            </div>
          ) : (
            <QuotaBar used={used} limit={FREE_LIMIT} />
          )}
        </div>
      </SettingsSection>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* ---------------- Free ---------------- */}
        <section
          className={cn("ai-card anim-rise relative flex flex-col p-6", !isPremium && "ring-2 ring-robin-blue/60")}
          style={{ "--delay": "180ms" } as CSSProperties}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-robin-navy">Free Plan</h2>
            {!isPremium && <StatusPill tone="ok">Current Plan</StatusPill>}
          </div>
          <div className="pt-3 text-4xl font-bold tracking-tight text-robin-navy">
            $0 <span className="text-sm font-normal text-slate-500">/ month</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Up to {FREE_LIMIT} company registrations</p>
          <div className="mt-5 flex-1">
            <FeatureList
              items={[
                <>Register up to <strong>{FREE_LIMIT} companies</strong></>,
                <>Standard Admin BR &amp; Auth Letter review</>,
                <>Automatic Company Dashboard provisioning</>,
              ]}
            />
          </div>
          <Button type="button" variant="outline" className="mt-6 h-11 w-full rounded-full border-robin-navy/20 text-robin-navy" disabled>
            {!isPremium ? "Active Plan" : "Included"}
          </Button>
        </section>

        {/* ---------------- Premium (gold) ---------------- */}
        <section className="gold-glow anim-rise relative flex flex-col p-6" style={{ "--delay": "260ms" } as CSSProperties}>
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
            <span className="gold-aura" />
            <span className="gold-spark" style={{ top: "14%", right: "10%", "--d": "0s" } as CSSProperties} />
            <span className="gold-spark" style={{ top: "46%", right: "5%", width: 8, height: 8, "--d": "1.2s" } as CSSProperties} />
            <span className="gold-spark" style={{ bottom: "20%", left: "7%", width: 9, height: 9, "--d": "2.1s" } as CSSProperties} />
            <span className="gold-spark" style={{ top: "9%", left: "46%", width: 7, height: 7, "--d": "0.7s" } as CSSProperties} />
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
            <span className="gold-text">$10</span> <span className="text-sm font-normal text-amber-900/70">/ month</span>
          </div>
          <p className="relative mt-1 flex items-center gap-1.5 text-sm text-amber-900/80">
            <InfinityIcon className="size-4" aria-hidden /> Unlimited company registrations
          </p>

          <div className="relative mt-5 flex-1">
            <FeatureList
              gold
              items={[
                <>Register <strong>unlimited</strong> companies</>,
                <>Priority verification queue for client companies</>,
                <>Full registrar audit &amp; status tracking</>,
              ]}
            />
          </div>

          {isPremium ? (
            <div className="relative mt-6 space-y-2.5">
              <Button type="button" className="ai-cta gold-cta w-full" disabled>
                <span className="inline-flex items-center gap-2">
                  <Check className="size-4" strokeWidth={3} aria-hidden /> Active Plan
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-full border-red-200 bg-white/70 text-red-600 hover:bg-red-50 hover:text-red-700"
                disabled={cancellingPlan}
                onClick={() => setShowCancelModal(true)}
              >
                {cancellingPlan ? "Cancelling..." : "Cancel Premium Plan"}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              className={cn("ai-cta gold-cta relative mt-6 w-full", updatingPlan && "ai-cta--busy")}
              disabled={updatingPlan}
              onClick={() => void handleUpgradeViaPayHere()}
            >
              {updatingPlan ? (
                <Thinking text="Opening PayHere" />
              ) : (
                <span className="inline-flex items-center gap-2">
                  <Crown className="size-4" aria-hidden /> Upgrade with PayHere ($10/mo)
                </span>
              )}
            </Button>
          )}
        </section>
      </div>

      {showCancelModal && (
        <Modal
          icon={TriangleAlert}
          title="Cancel Premium Plan?"
          tone="danger"
          onClose={() => (cancellingPlan ? undefined : setShowCancelModal(false))}
          actions={
            <>
              <Button type="button" variant="outline" className={AI_OUTLINE} disabled={cancellingPlan} onClick={() => setShowCancelModal(false)}>
                Keep Premium
              </Button>
              <Button
                type="button"
                disabled={cancellingPlan}
                className={cn("ai-cta ai-cta--sm ai-cta--danger px-6", cancellingPlan && "ai-cta--busy-danger")}
                onClick={() => void handleCancelSubscription()}
              >
                {cancellingPlan ? <Thinking text="Cancelling" /> : "Confirm Cancellation"}
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Are you sure you want to cancel your <strong className="text-robin-navy">Premium Plan ($10/month)</strong> and revert to the{" "}
            <strong className="text-robin-navy">Free Plan</strong>?
          </p>
          {applications.length > FREE_LIMIT && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              You currently have <strong>{applications.length}</strong> company registrations. Your existing submissions will remain safe, but you
              won&apos;t be able to add new submissions on the Free Plan ({FREE_LIMIT} limit) unless you upgrade again.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
