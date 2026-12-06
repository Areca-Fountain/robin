"use client";

// Admin: register companies as issuers on the Midnight contract.
// Companies enroll from their dashboard; this page lists them and registers each one.

import { useCallback, useEffect, useState } from "react";
import RoleGate from "@/components/auth/RoleGate";
import { Network, RefreshCw, Upload } from "lucide-react";
import AdminFrame from "@/components/admin/AdminFrame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/dashboard/charts";
import { AI_FIELD, AI_OUTLINE, CodeBlock, EmptyState, Field, PageHero, StatusPill, StepCard } from "@/components/dashboard/ai-ui";
import { cn } from "@/lib/utils";
import { authedPost } from "@/lib/client-auth";
import { supabase } from "@/lib/supabase";
import { connectLaceMidnight } from "@/lib/midnight/lace-connector";
import { MIDNIGHT_CONTRACT_ADDRESS } from "@/lib/midnight/config";
import { loadRobinContractModule } from "@/lib/midnight/load-contract";
import { randomBytes32 } from "../../../../midnight/witnesses";
import { isHex32, toHex } from "@/lib/midnight/credential";

interface IssuerRow {
  company_id: string;
  issuer_id: string;
  status: "pending" | "registered" | "removed";
  registered_tx: string | null;
  updated_at: string;
  companyName: string | null;
}

function errText(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const cause = (e as Error & { cause?: unknown }).cause;
  return cause instanceof Error ? `${e.message} (${cause.message})` : e.message;
}

export default function RegisterIssuerPage() {
  return (
    <RoleGate role="admin">
      <RegisterIssuers />
    </RoleGate>
  );
}

function RegisterIssuers() {
  const [adminSecret, setAdminSecret] = useState("");
  const [rows, setRows] = useState<IssuerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [log, setLog] = useState<string[]>([]);

  // advanced / testing
  const [manualCompanyId, setManualCompanyId] = useState("");
  const [manualIssuerId, setManualIssuerId] = useState("");
  const [testSecret, setTestSecret] = useState("");

  const add = useCallback((m: string) => setLog((l) => [...l, m]), []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/midnight/issuers", {
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not load companies.");
      setRows((json.issuers as IssuerRow[]) ?? []);
    } catch (e) {
      add(`ERROR: ${errText(e)}`);
    } finally {
      setLoading(false);
    }
  }, [add]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const { data } = await supabase.auth.getSession();
        const res = await fetch("/api/midnight/issuers", {
          headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) throw new Error(json.error ?? "Could not load companies.");
        setRows((json.issuers as IssuerRow[]) ?? []);
      } catch (e) {
        if (active) add(`ERROR: ${errText(e)}`);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [add]);

  async function onSecretFile(file: File | undefined) {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      if (!isHex32(json.adminSecret ?? "")) throw new Error("adminSecret is not 64 hex characters.");
      setAdminSecret(json.adminSecret);
      add("Admin secret loaded (kept in memory only, never uploaded).");
      if (json.contractAddress && json.contractAddress !== MIDNIGHT_CONTRACT_ADDRESS) {
        add("WARNING: the file's contract address differs from NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS.");
      }
    } catch (e) {
      add(`ERROR reading secret file: ${errText(e)}`);
    }
  }

  /** Registers one issuer on-chain, then marks it registered in the database. */
  async function register(issuerId: string, companyId: string, label: string) {
    setWorkingId(issuerId);
    try {
      if (!MIDNIGHT_CONTRACT_ADDRESS) throw new Error("NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS is not set.");
      if (!isHex32(adminSecret)) throw new Error("Load the admin secret file first.");
      if (!isHex32(issuerId)) throw new Error("issuerId must be 64 hex characters.");

      add(`${label}: connecting to your Midnight wallet...`);
      const wallet = await connectLaceMidnight();

      add(`${label}: calling registerIssuer. Approve in your wallet; proving can take a minute...`);
      const { callRegisterIssuer } = await import("@/lib/midnight/contract-api");
      const txId = await callRegisterIssuer(wallet, adminSecret, issuerId.trim().toLowerCase());
      add(`${label}: registered on-chain. tx: ${txId}`);

      if (companyId.trim()) {
        const res = await authedPost("/api/midnight/issuers", {
          action: "confirm_onchain",
          companyId: companyId.trim(),
          registeredTx: txId,
        });
        const json = await res.json().catch(() => ({}));
        add(
          res.ok
            ? `${label}: database updated, status = registered.`
            : `${label}: database NOT updated: ${json.error ?? res.status}`
        );
      }
      await load();
    } catch (e) {
      add(`${label}: ERROR: ${errText(e)}`);
      console.error(e);
    } finally {
      setWorkingId("");
    }
  }

  async function makeTestIssuer() {
    try {
      const secret = randomBytes32();
      const mod = await loadRobinContractModule();
      const id = mod.pureCircuits.issuerIdOf(secret);
      setTestSecret(toHex(secret));
      setManualIssuerId(toHex(id));
      add("Test issuer created. Download its secret: it is needed to issue letters as this test issuer.");
    } catch (e) {
      add(`ERROR: ${errText(e)}`);
    }
  }

  function downloadTestSecret() {
    const blob = new Blob([JSON.stringify({ issuerSecret: testSecret, issuerId: manualIssuerId }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "robin-test-issuer-secret.json";
    a.click();
  }

  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");

  return (
    <AdminFrame title="Midnight issuers" onRefresh={() => void load()} loading={loading}>
      <PageHero
        icon={Network}
        title="Midnight issuers"
        subtitle="Companies that enrolled a private-letter key. Register each one on the Midnight contract so its letters are accepted."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <StepCard
            n={1}
            delay={60}
            done={Boolean(adminSecret)}
            title="Admin secret"
            description="The file from the deploy page (robin-midnight-admin-secret.json). It stays in this tab only."
          >
            <label className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-robin-blue/35 bg-robin-blue/5 px-4 py-4 transition-all hover:-translate-y-0.5 hover:bg-robin-blue/10">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-robin-blue shadow-[0_6px_16px_rgba(0,136,235,0.2)]">
                <Upload className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-sm text-slate-600">
                <span className="font-semibold text-robin-navy">Choose the secret file</span>
                <span className="block">JSON file, never uploaded anywhere</span>
              </span>
              <StatusPill tone={adminSecret ? "ok" : "off"}>{adminSecret ? "Loaded" : "Not loaded"}</StatusPill>
              <Input
                type="file"
                accept="application/json"
                className="sr-only"
                onChange={(e) => void onSecretFile(e.target.files?.[0])}
              />
            </label>
          </StepCard>

          <StepCard
            n={2}
            delay={140}
            done={!loading && pending.length === 0 && rows.length > 0}
            title={`Waiting for registration (${pending.length})`}
            description="Companies that enrolled and are not on the contract yet."
          >
            <div className="mb-4 flex justify-end">
              <Button variant="outline" className={cn(AI_OUTLINE, "gap-2")} onClick={() => void load()} disabled={loading}>
                <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden />
                {loading ? "Loading…" : "Refresh"}
              </Button>
            </div>
            {!loading && pending.length === 0 && <EmptyState icon={Network}>No companies are waiting.</EmptyState>}
            <ul className="space-y-3">
              {pending.map((r, i) => (
                <li
                  key={r.company_id}
                  className="vf-row rounded-2xl border border-robin-navy/10 bg-white/70 p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,61,138,0.10)]"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-robin-navy">{r.companyName ?? "Unknown company"}</p>
                      <p className="mt-1 break-all text-xs text-slate-500">Company ID: {r.company_id}</p>
                      <p className="break-all font-mono text-xs text-slate-500">Issuer ID: {r.issuer_id}</p>
                    </div>
                    <StatusPill tone="wait">Pending</StatusPill>
                  </div>
                  <Button
                    className={cn("ai-cta mt-3 px-6", workingId === r.issuer_id && "ai-cta--busy")}
                    disabled={!adminSecret || Boolean(workingId)}
                    onClick={() => void register(r.issuer_id, r.company_id, r.companyName ?? r.company_id)}
                  >
                    {workingId === r.issuer_id ? "Working…" : "Register on Midnight"}
                  </Button>
                </li>
              ))}
            </ul>
          </StepCard>

          <Panel delay={220} className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-robin-navy">Already handled ({done.length})</h2>
            <div className="mt-4">
              {done.length === 0 ? (
                <EmptyState icon={Network}>Nothing yet.</EmptyState>
              ) : (
                <ul className="divide-y divide-robin-navy/10">
                  {done.map((r, i) => (
                    <li
                      key={r.company_id}
                      className="vf-row flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      <span className="font-medium text-slate-900">{r.companyName ?? r.company_id}</span>
                      <StatusPill tone={r.status === "registered" ? "ok" : "bad"}>{r.status}</StatusPill>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>

          <details className="group rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md">
            <summary className="cursor-pointer text-sm font-semibold text-robin-navy">
              Advanced: register by hand or create a test issuer
            </summary>
            <div className="mt-4 space-y-4">
              <Field>
                <Label htmlFor="mCompany">Company ID (optional, updates the database)</Label>
                <Input id="mCompany" className={AI_FIELD} value={manualCompanyId} onChange={(e) => setManualCompanyId(e.target.value)} />
              </Field>
              <Field>
                <Label htmlFor="mIssuer">Issuer ID (64 hex)</Label>
                <Input id="mIssuer" className={AI_FIELD} value={manualIssuerId} onChange={(e) => setManualIssuerId(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" className={AI_OUTLINE} onClick={() => void makeTestIssuer()}>
                  Generate test issuer
                </Button>
                {testSecret && (
                  <Button variant="outline" className={AI_OUTLINE} onClick={downloadTestSecret}>
                    Download test issuer secret
                  </Button>
                )}
                <Button
                  className="ai-cta px-6"
                  disabled={!adminSecret || Boolean(workingId)}
                  onClick={() => void register(manualIssuerId, manualCompanyId, "Manual")}
                >
                  Register on Midnight
                </Button>
              </div>
            </div>
          </details>
        </div>

        <aside className="xl:sticky xl:top-2">
          <Panel delay={160} className="p-5">
            <h3 className="text-sm font-semibold text-robin-navy">Activity</h3>
            <div className="mt-3">
              {log.length ? (
                <CodeBlock title="registration log" className="max-h-96 whitespace-pre-wrap break-words">
                  {log.join("\n")}
                </CodeBlock>
              ) : (
                <EmptyState icon={Network}>Activity appears here.</EmptyState>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </AdminFrame>
  );
}
