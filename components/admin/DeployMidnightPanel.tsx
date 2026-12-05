"use client";

// Admin: deploy the robin_private contract to Midnight (one time).
// Presentation uses the same kit as the company dashboard (glass cards, StepCard,
// StatusPill, CodeBlock, SuccessBadge, ai-cta buttons). The deploy LOGIC is unchanged:
//   1. Generate the admin secret (random 32 bytes, created in this tab).
//   2. Download it BEFORE deploying. It is the only key that can register issuers.
//   3. Connect the Midnight wallet and deploy (approve in the wallet; proving takes a while).
//   4. Copy the contract address into NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS.

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  KeyRound,
  Moon,
  Rocket,
  ShieldCheck,
  Wallet,
  Server,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/charts";
import {
  AI_OUTLINE,
  CodeBlock,
  EmptyState,
  Notice,
  PageHero,
  StatusPill,
  StepCard,
  SuccessBadge,
} from "@/components/dashboard/ai-ui";
import { connectLaceMidnight, type ConnectedMidnightWallet } from "@/lib/midnight/lace-connector";
import { MIDNIGHT_CONTRACT_ADDRESS, MIDNIGHT_NETWORK_ID } from "@/lib/midnight/config";
import { toHex } from "@/lib/midnight/credential";
import { randomBytes32 } from "../../midnight/witnesses";
import { cn } from "@/lib/utils";

function errText(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const cause = (e as Error & { cause?: unknown }).cause;
  return cause instanceof Error ? `${e.message} (${cause.message})` : e.message;
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CTA = "ai-cta gap-2 px-6";

/** Small tile in the status strip. */
function Tile({
  icon: Icon,
  label,
  value,
  tone,
  delay,
}: {
  icon: typeof Moon;
  label: string;
  value: string;
  tone: "ok" | "wait" | "off";
  delay: number;
}) {
  return (
    <Panel delay={delay} className="flex items-center gap-3 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue text-white shadow-[0_8px_20px_rgba(0,136,235,0.35)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-robin-navy" title={value}>
          {value}
        </p>
      </div>
      <StatusPill tone={tone}>{tone === "ok" ? "Ready" : tone === "wait" ? "Pending" : "Not set"}</StatusPill>
    </Panel>
  );
}

export default function DeployMidnightPanel() {
  const [adminSecret, setAdminSecret] = useState(""); // 64 hex, memory only
  const [secretSaved, setSecretSaved] = useState(false);
  const [wallet, setWallet] = useState<ConnectedMidnightWallet | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [result, setResult] = useState<{ contractAddress: string; txId: string } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<null | "secret" | "deploy">(null);

  const add = (m: string) => setLog((l) => [...l, m]);
  const alreadyConfigured = Boolean(MIDNIGHT_CONTRACT_ADDRESS);

  function generateSecret(force = false) {
    if (adminSecret && !secretSaved && !force) {
      setConfirm("secret");
      return;
    }
    setConfirm(null);
    setAdminSecret(toHex(randomBytes32()));
    setSecretSaved(false);
    add("New admin secret generated. Download it before deploying.");
  }

  function downloadSecret() {
    downloadJson("robin-midnight-admin-secret.json", {
      adminSecret,
      contractAddress: result?.contractAddress ?? "",
      network: MIDNIGHT_NETWORK_ID,
      ...(result ? { deployTx: result.txId } : {}),
      createdAt: new Date().toISOString(),
    });
    setSecretSaved(true);
    add(
      result
        ? "Admin secret file downloaded (with the contract address)."
        : "Admin secret file downloaded. Deploy next, then download it again to include the address.",
    );
  }

  async function connect() {
    setConnecting(true);
    try {
      add("Connecting to your Midnight wallet...");
      const w = await connectLaceMidnight();
      setWallet(w);
      add(`Connected: ${w.walletName} on ${MIDNIGHT_NETWORK_ID}.`);
    } catch (e) {
      add(`ERROR: ${errText(e)}`);
      console.error(e);
    } finally {
      setConnecting(false);
    }
  }

  async function deploy(force = false) {
    if (!wallet || !adminSecret || !secretSaved) return;
    if (alreadyConfigured && !force) {
      setConfirm("deploy");
      return;
    }
    setConfirm(null);
    setDeploying(true);
    try {
      add("Deploying robin_private. Approve in your wallet; proving can take a minute or two...");
      const { deployRobinPrivate } = await import("@/lib/midnight/contract-api");
      const { fromHex } = await import("@/lib/midnight/credential");
      const out = await deployRobinPrivate(wallet, fromHex(adminSecret));
      setResult(out);
      add(`Deployed. Contract address: ${out.contractAddress}`);
      add(`Deploy tx: ${out.txId}`);

      // Save a copy that includes the address right away.
      downloadJson("robin-midnight-admin-secret.json", {
        adminSecret,
        contractAddress: out.contractAddress,
        network: MIDNIGHT_NETWORK_ID,
        deployTx: out.txId,
        createdAt: new Date().toISOString(),
      });
      add("Downloaded robin-midnight-admin-secret.json with the contract address. Keep it safe.");
    } catch (e) {
      add(`ERROR: ${errText(e)}`);
      console.error(e);
    } finally {
      setDeploying(false);
    }
  }

  const canDeploy = Boolean(wallet && adminSecret && secretSaved && !deploying && !result);

  return (
    <>
      <PageHero
        icon={Rocket}
        title="Deploy Midnight contract"
        subtitle="One-time setup. Publishes robin_private to the Midnight network and creates the admin key that registers verified companies."
        actions={
          <Link
            href="/admin/midnight/issuers"
            className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-white/80 bg-white/85 px-4 text-sm font-semibold text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white"
          >
            Already deployed? Midnight issuers <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

      {/* status strip */}
      <div className="grid gap-4 md:grid-cols-3">
        <Tile icon={Moon} label="Network" value={MIDNIGHT_NETWORK_ID} tone="ok" delay={60} />
        <Tile
          icon={Wallet}
          label="Wallet"
          value={wallet ? wallet.walletName : "Not connected"}
          tone={wallet ? "ok" : "off"}
          delay={120}
        />
        <Tile
          icon={ShieldCheck}
          label="Contract"
          value={result ? "Just deployed" : alreadyConfigured ? "Configured" : "Not deployed"}
          tone={result || alreadyConfigured ? "ok" : "wait"}
          delay={180}
        />
      </div>

      {alreadyConfigured && !result && (
        <Notice tone="warn">
          <TriangleAlert className="mr-2 inline size-4 align-[-2px]" aria-hidden />
          A contract address is already configured:{" "}
          <span className="break-all font-mono text-xs">{MIDNIGHT_CONTRACT_ADDRESS}</span>. Deploying again creates a
          new contract and issuers registered on the old one will need registering again.
        </Notice>
      )}

      {confirm && (
        <Notice tone="warn">
          <span className="block font-semibold">
            {confirm === "secret" ? "Discard the secret that is not downloaded yet?" : "Deploy a NEW contract?"}
          </span>
          <span className="mt-1 block">
            {confirm === "secret"
              ? "You have a secret that is not downloaded. Generating a new one discards it."
              : "NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS is already set. Companies registered on the old contract will need registering again."}
          </span>
          <span className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              className="h-8 rounded-full bg-amber-600 px-4 text-white hover:bg-amber-700"
              onClick={() => (confirm === "secret" ? generateSecret(true) : void deploy(true))}
            >
              {confirm === "secret" ? "Generate anyway" : "Deploy anyway"}
            </Button>
            <Button size="sm" variant="outline" className="h-8 rounded-full px-4" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </span>
        </Notice>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* steps */}
        <div className="space-y-5">
          <StepCard
            n={1}
            delay={80}
            done={secretSaved}
            title="Admin secret"
            description="A random key made in this tab. It is the only thing that can register issuers and it is stored nowhere else, so download it before you deploy."
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                className={cn(AI_OUTLINE, "gap-2")}
                onClick={() => generateSecret()}
                disabled={deploying || Boolean(result)}
              >
                <KeyRound className="size-4" aria-hidden />
                {adminSecret ? "Generate a new secret" : "Generate admin secret"}
              </Button>
              <Button className={CTA} onClick={downloadSecret} disabled={!adminSecret}>
                <Download className="size-4" aria-hidden />
                Download admin secret
              </Button>
              {secretSaved && <StatusPill tone="ok">Downloaded</StatusPill>}
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              {adminSecret ? (
                <>
                  <span className="font-mono tracking-widest text-robin-navy" aria-hidden>
                    ••••••••••••••••
                  </span>
                  Secret ready (hidden). It never leaves this browser except in the file you download.
                </>
              ) : (
                "No secret yet."
              )}
            </p>
          </StepCard>

          <StepCard
            n={2}
            delay={160}
            done={Boolean(wallet)}
            title="Midnight wallet"
            description={`Lace with Midnight enabled, on ${MIDNIGHT_NETWORK_ID}, with tNIGHT and DUST to pay fees. The proof server must be running (Docker, port 6300).`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                className={cn(AI_OUTLINE, "gap-2")}
                onClick={() => void connect()}
                disabled={connecting || deploying}
              >
                <Wallet className="size-4" aria-hidden />
                {connecting ? "Connecting…" : wallet ? "Reconnect" : "Connect wallet"}
              </Button>
              {wallet && <StatusPill tone="ok">Connected</StatusPill>}
            </div>
            {wallet && (
              <p className="vf-fade mt-3 break-all rounded-2xl border border-robin-navy/10 bg-robin-navy/5 px-3 py-2 font-mono text-xs text-slate-600">
                {wallet.unshieldedAddress}
              </p>
            )}
          </StepCard>

          <StepCard
            n={3}
            delay={240}
            done={Boolean(result)}
            title="Deploy"
            description="The wallet will ask you to approve. Keep this tab open until the address appears below."
          >
            <Button
              className={cn(CTA, deploying && "ai-cta--busy", result && "ai-cta--go !opacity-100 !filter-none")}
              onClick={() => void deploy()}
              disabled={!canDeploy}
            >
              <Rocket className="size-4" aria-hidden />
              {deploying ? "Deploying…" : result ? "Deployed" : "Deploy contract"}
            </Button>
            {deploying && (
              <div className="vf-fade mt-4" role="status">
                <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
                  <div className="mn-indeterminate" />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Waiting for wallet approval and proof generation<span className="vf-dots" aria-hidden />
                </p>
              </div>
            )}
            {!secretSaved && !result && (
              <p className="mt-3 text-sm text-slate-500">Download the admin secret first (step 1) to unlock this button.</p>
            )}
          </StepCard>

          {result && (
            <section className="ai-card anim-rise relative overflow-hidden !border-emerald-300 p-6 sm:p-8">
              <SuccessBadge />
              <h2 className="mt-6 text-center text-xl font-semibold text-emerald-900">Contract deployed. Finish setup</h2>
              <p className="mt-1 text-center text-sm text-emerald-800/80">
                The admin secret file was downloaded with the address inside.
              </p>

              <div className="mt-6 space-y-4 text-sm text-slate-800">
                <div>
                  <p className="mb-1.5 font-medium text-robin-navy">Contract address</p>
                  <CodeBlock title={`robin_private · ${MIDNIGHT_NETWORK_ID}`}>{result.contractAddress}</CodeBlock>
                </div>
                <div>
                  <p className="mb-1.5 font-medium text-robin-navy">
                    Put this in <span className="font-mono">.env.local</span> (one line, no quotes)
                  </p>
                  <CodeBlock title=".env.local">{`NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS=${result.contractAddress}`}</CodeBlock>
                </div>
                <ol className="list-decimal space-y-1.5 pl-5 text-slate-700">
                  <li>On Vercel, add the same variable and redeploy.</li>
                  <li>
                    Restart <span className="font-mono">npm run dev</span> so the app picks it up.
                  </li>
                  <li>Keep robin-midnight-admin-secret.json somewhere safe. Losing it means redeploying.</li>
                </ol>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button variant="outline" className={cn(AI_OUTLINE, "gap-2")} onClick={downloadSecret}>
                    <Download className="size-4" aria-hidden />
                    Download admin secret again
                  </Button>
                  <Link href="/admin/midnight/issuers" className={cn("ai-cta inline-flex items-center justify-center gap-2 px-6 text-sm")}>
                    Continue to Midnight issuers <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* side column */}
        <aside className="space-y-5 xl:sticky xl:top-2">
          <Panel delay={120} className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-robin-navy">
              <Server className="size-4 text-robin-blue" aria-hidden /> Before you start
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {[
                "Lace wallet with Midnight enabled",
                `Network set to ${MIDNIGHT_NETWORK_ID}`,
                "tNIGHT balance and DUST designated for fees",
                "Proof server running on port 6300",
              ].map((t, i) => (
                <li key={t} className="vf-row flex items-start gap-2" style={{ "--i": i } as React.CSSProperties}>
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-robin-blue" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel delay={200} className="p-5">
            <h3 className="text-sm font-semibold text-robin-navy">Activity</h3>
            <div className="mt-3">
              {log.length ? (
                <CodeBlock title="deploy log" className="max-h-72 whitespace-pre-wrap break-words">
                  {log.join("\n")}
                </CodeBlock>
              ) : (
                <EmptyState icon={Moon}>Activity appears here as you go through the steps.</EmptyState>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
