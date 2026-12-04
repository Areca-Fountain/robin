"use client";

import { useState } from "react";
import type { BrowserWallet } from "@meshsdk/core";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Plug, Unplug, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice, StatusPill, Thinking, AI_OUTLINE } from "@/components/dashboard/ai-ui";
import { hasRealWallet } from "@/lib/wallet-status";
import { walletKey } from "@/lib/wallet-key";

/**
 * Shows the company's wallet. The primary or secondary account can connect a Lace
 * wallet, change it to a different one, or disconnect it here.
 * Used in Account Settings.
 */
export default function WalletSetupCard() {
  const { me, authFetch, refresh } = useCompany();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!me) return null;

  const hasWallet = hasRealWallet(me.company.walletAddress);
  const canConnect = me.role !== "team";

  /** Opens Lace and saves its address as the company wallet (first connect or change) */
  async function handleConnect() {
    const changing = hasWallet;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const mesh = await import("@meshsdk/core");

      let wallet: BrowserWallet;
      try {
        wallet = await mesh.BrowserWallet.enable("lace");
      } catch {
        throw new Error(
          "Could not open Lace. Install the Lace extension, unlock it, refresh this page and try again."
        );
      }

      if ((await wallet.getNetworkId()) !== 0) {
        throw new Error(
          "Lace is on the Cardano mainnet. Switch Lace to the Preprod test network and connect again."
        );
      }

      const address = await wallet.getChangeAddress();

      if (changing) {
        const sameWallet = walletKey(address) === walletKey(me!.company.walletAddress);
        if (sameWallet) {
          throw new Error(
            "Lace is still on the current company wallet. Switch to the new wallet in Lace first, then press Change wallet again."
          );
        }
        const ok = window.confirm(
          "Replace the company wallet with the wallet currently selected in Lace?\n\n" +
            "New letters will be paid for and signed with the new wallet. Letters already issued can only be revoked with the wallet that issued them."
        );
        if (!ok) return;
      }

      const res = await authFetch("/api/company/wallet", { action: "connect", walletAddress: address });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not connect the wallet.");

      await refresh();
      setNotice(changing ? "Company wallet changed." : "Wallet connected.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect the wallet.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    const ok = window.confirm(
      "Disconnect the company wallet?\n\n" +
        "You will not be able to issue letters until you connect a wallet again. Letters already issued can only be revoked with the wallet that issued them."
    );
    if (!ok) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await authFetch("/api/company/wallet", { action: "disconnect" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not disconnect the wallet.");

      await refresh();
      setNotice("Wallet disconnected.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not disconnect the wallet.");
    } finally {
      setBusy(false);
    }
  }

  const feedback = (
    <>
      {notice && <Notice tone="ok">{notice}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
    </>
  );

  if (hasWallet) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm font-medium text-slate-500">Connected wallet</p>
          <StatusPill tone="ok">Connected</StatusPill>
        </div>
        <code className="vf-fade block break-all rounded-2xl border border-robin-navy/10 bg-white p-3 font-mono text-xs text-robin-navy shadow-[0_6px_16px_rgba(15,61,138,0.06)]">
          {me.company.walletAddress}
        </code>
        <p className="text-xs text-slate-500">
          New letters must be signed with this wallet. Letters already issued can only be revoked
          with the wallet that issued them.
        </p>
        {canConnect && (
          <>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                type="button"
                onClick={handleConnect}
                disabled={busy}
                className={`ai-cta ai-cta--sm ${busy ? "ai-cta--busy" : ""}`}
              >
                {busy ? (
                  <Thinking text="Working" />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Plug className="size-4" aria-hidden />
                    Change wallet
                  </span>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDisconnect}
                disabled={busy}
                className={`${AI_OUTLINE} h-[2.4rem] border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700`}
              >
                <Unplug className="size-4" aria-hidden />
                Disconnect
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              To change it, switch to the new wallet in Lace first, then press Change wallet.
            </p>
          </>
        )}
        {feedback}
      </div>
    );
  }

  return (
    <div className="vf-fade space-y-3 rounded-2xl border border-amber-300 bg-linear-to-br from-amber-50 to-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="ai-danger-icon grid size-9 place-items-center rounded-full bg-amber-100 text-amber-600 [animation-name:none]">
          <Wallet className="size-[18px]" aria-hidden />
        </span>
        <p className="font-semibold text-amber-900">Connected wallet</p>
        <StatusPill tone="wait">Not connected</StatusPill>
      </div>
      <p className="text-sm text-amber-900">
        No wallet is connected to this company yet. Connect the Lace wallet (Preprod network)
        that will pay for and sign your letters. You can change or disconnect it later from
        this page.
      </p>
      {canConnect ? (
        <Button
          type="button"
          onClick={handleConnect}
          disabled={busy}
          className={`ai-cta ai-cta--sm ${busy ? "ai-cta--busy" : ""}`}
        >
          {busy ? (
            <Thinking text="Connecting" />
          ) : (
            <span className="inline-flex items-center gap-2">
              <Plug className="size-4" aria-hidden />
              Connect Lace wallet
            </span>
          )}
        </Button>
      ) : (
        <p className="text-sm text-amber-900">
          Ask the company&apos;s primary account to connect the wallet.
        </p>
      )}
      {feedback}
    </div>
  );
}
