"use client";

import React, { useState } from "react";
import { Ban, ShieldAlert } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { walletKey } from "@/lib/wallet-key";
import { PrivateLettersPromo } from "@/components/dashboard/PrivateLettersCard";
import {
  AI_FIELD,
  AI_OUTLINE,
  ChainStepper,
  Field,
  Notice,
  PageHero,
  StepCard,
  SuccessBadge,
  Thinking,
} from "@/components/dashboard/ai-ui";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Step = "idle" | "lookup" | "wallet" | "sign" | "done";

const CHAIN_STEPS = [
  { key: "lookup", label: "Finding the letter's record on Cardano" },
  { key: "wallet", label: "Checking your company wallet in Lace" },
  { key: "sign", label: "Approve the revoke transaction in Lace" },
];

export default function RevokeLetterPage() {
  const { me, authFetch, refresh } = useCompany();
  const [letterRef, setLetterRef] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const [revokedTx, setRevokedTx] = useState("");

  const busy = step === "lookup" || step === "wallet" || step === "sign";
  const chainCurrent = CHAIN_STEPS.findIndex((s) => s.key === step);

  async function handleRevoke(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    setError("");
    setRevokedTx("");

    // Accept the letter id or the full verification link
    const letterId = letterRef.trim().replace(/\/+$/, "").split("/").pop() ?? "";
    if (!UUID_REGEX.test(letterId)) {
      setError("Paste the letter id or its verification link.");
      return;
    }

    try {
      // 1. Find the letter's registry UTxO
      setStep("lookup");
      const res = await fetch(`/api/letters/utxo?letterId=${letterId}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not find this letter.");
      if (data.spent) {
        await authFetch("/api/letters/mark-revoked", { letterId });
        await refresh();
        throw new Error("This letter has already been revoked.");
      }

      // 2. Connect the company wallet
      setStep("wallet");
      const mesh = await import("@meshsdk/core");
      let wallet;
      try {
        wallet = await mesh.BrowserWallet.enable("lace");
      } catch {
        throw new Error("Could not open Lace. Unlock the extension, refresh and try again.");
      }
      if ((await wallet.getNetworkId()) !== 0) {
        throw new Error("Lace is on mainnet. Switch it to the Preprod test network.");
      }
      const address = await wallet.getChangeAddress();
      const connected = walletKey(address);
      const registered = walletKey(me.company.walletAddress);
      if (!connected || !registered || connected !== registered) {
        throw new Error("This is not your company's registered wallet. Switch wallets in Lace.");
      }

      // 3. Build, sign and send the revoke transaction
      //    (the contract rejects it unless the issuer's key signs)
      setStep("sign");
      const { revokeLetterOnChain } = await import("@/lib/letter-tx");
      const txHash = await revokeLetterOnChain(wallet, {
        txHash: data.txHash,
        outputIndex: data.outputIndex,
        amount: data.amount,
      });

      await authFetch("/api/letters/mark-revoked", { letterId });
      await refresh();
      setRevokedTx(txHash);
      setStep("done");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/declin|reject|cancel|denied/i.test(message)) {
        setError("You cancelled the request in Lace. Nothing was sent.");
      } else {
        setError(message);
      }
      console.error(err);
      setStep("idle");
    }
  }

  function resetForNext() {
    setLetterRef("");
    setError("");
    setRevokedTx("");
    setStep("idle");
  }

  if (!me) return null;

  // ---- success -------------------------------------------------------------
  if (step === "done" && revokedTx) {
    return (
      <div className="mx-auto max-w-2xl">
        <section className="ai-card vf-card-glow anim-rise relative p-6 text-center sm:p-8">
          <SuccessBadge />
          <span
            className="vf-fade mt-5 inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800"
            style={{ animationDelay: "0.5s" }}
          >
            Revoke sent to Cardano
          </span>
          <h1
            className="vf-fade mt-3 text-3xl font-bold tracking-tight text-robin-navy"
            style={{ animationDelay: "0.6s" }}
          >
            Letter revoked
          </h1>
          <p className="vf-fade mt-1 text-sm text-slate-600" style={{ animationDelay: "0.7s" }}>
            It shows as revoked once Cardano confirms the transaction (about a minute). After that,
            anyone who scans the letter will see it as revoked.
          </p>

          <div className="mt-6 space-y-4 text-left text-sm">
            <div className="vf-row" style={{ "--i": 6 } as React.CSSProperties}>
              <span className="mb-1 block text-xs font-medium text-slate-500">Transaction</span>
              <a
                href={`https://preprod.cardanoscan.io/transaction/${revokedTx}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block break-all rounded-xl border border-robin-navy/10 bg-white p-2.5 text-xs text-robin-blue transition-colors hover:border-robin-blue/40 hover:underline"
              >
                {revokedTx}
              </a>
            </div>
            <Button variant="outline" className={`${AI_OUTLINE} w-full`} onClick={resetForNext}>
              Revoke another letter
            </Button>
          </div>
        </section>
      </div>
    );
  }

  // ---- form ----------------------------------------------------------------
  return (
    <div className="space-y-6">
      <PageHero
        icon={Ban}
        title="Revoke Service Letter"
        subtitle="Revoking spends the letter's record in the Robin contract. After it confirms, anyone who scans the letter will see it as revoked."
      />

      <div className="anim-rise" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <PrivateLettersPromo variant="revoke" />
      </div>

      <section
        className="ai-card ai-card--alert anim-rise flex items-start gap-3 px-5 py-4 text-sm text-red-900"
        style={{ "--delay": "100ms" } as React.CSSProperties}
      >
        <span className="ai-danger-icon mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-red-100 text-red-600">
          <ShieldAlert className="size-4" aria-hidden />
        </span>
        <p>
          <strong>This cannot be undone.</strong> Once the transaction is confirmed on Cardano the
          letter stays revoked permanently. Only your company&apos;s registered wallet can revoke.
        </p>
      </section>

      <form onSubmit={handleRevoke} className="space-y-6">
        <StepCard
          n={1}
          title="Letter to revoke"
          description="Paste the letter id or its verification link."
          done={step === "done" || (busy && !!letterRef.trim())}
          delay={140}
        >
          <div className="space-y-4">
            <fieldset disabled={busy} className="space-y-4">
              <Field>
                <Label htmlFor="letterRef">Letter id or link</Label>
                <Input
                  id="letterRef"
                  className={AI_FIELD}
                  value={letterRef}
                  onChange={(e) => setLetterRef(e.target.value)}
                  placeholder="https://…/prove/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </Field>
            </fieldset>

            {busy && <ChainStepper steps={CHAIN_STEPS} current={Math.max(chainCurrent, 0)} />}

            {error && <Notice tone="error">{error}</Notice>}

            <Button type="submit" disabled={busy} className={`ai-cta ai-cta--danger w-full ${busy ? "ai-cta--busy-danger" : ""}`}>
              {busy ? (
                <Thinking text={step === "sign" ? "Approve in Lace" : "Working"} />
              ) : (
                <span className="inline-flex items-center gap-2">
                  <Ban className="size-4" aria-hidden />
                  Revoke letter
                </span>
              )}
            </Button>
          </div>
        </StepCard>
      </form>
    </div>
  );
}
