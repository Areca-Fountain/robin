"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, ShieldAlert } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AI_OUTLINE,
  CodeBlock,
  EmptyState,
  Field,
  Notice,
  QuotaBar,
  StatusPill,
  StepCard,
  Thinking,
} from "@/components/dashboard/ai-ui";

interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

interface NewKey {
  key: string;
  name: string;
}

const MAX_ACTIVE = 5;

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString() : "Never";
}

export default function ApiKeysPanel() {
  const { me, authFetch } = useCompany();
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newKey, setNewKey] = useState<NewKey | null>(null);
  const [copied, setCopied] = useState(false);
  /** id of the key whose "are you sure?" row is open */
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const reloadKeys = useCallback(async () => {
    try {
      const res = await authFetch("/api/company/api-keys", { action: "list" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load API keys.");
      setKeys(data.keys as ApiKeyRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load API keys.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const res = await authFetch("/api/company/api-keys", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load API keys.");
        setKeys(data.keys as ApiKeyRow[]);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load API keys.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, [authFetch]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const res = await authFetch("/api/company/api-keys", { action: "create", name });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the key.");
      setNewKey({ key: data.key as string, name: data.name as string });
      setName("");
      await reloadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the key.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(row: ApiKeyRow) {
    setBusy(true);
    setError("");
    try {
      const res = await authFetch("/api/company/api-keys", { action: "revoke", id: row.id });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not revoke the key.");
      setConfirmId(null);
      await reloadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke the key.");
    } finally {
      setBusy(false);
    }
  }

  async function copyKey() {
    if (!newKey) return;
    try {
      await navigator.clipboard.writeText(newKey.key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy automatically. Select the key and copy it by hand.");
    }
  }

  if (!me) return null;

  if (me.role === "team") {
    return (
      <section className="ai-card anim-rise flex items-start gap-3 px-5 py-4 text-sm text-slate-700">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-robin-blue/10 text-robin-blue">
          <ShieldAlert className="size-4" aria-hidden />
        </span>
        <p>Only the primary and secondary accounts can manage API keys.</p>
      </section>
    );
  }

  const activeCount = keys.filter((k) => !k.revokedAt).length;
  const limitReached = activeCount >= MAX_ACTIVE;

  return (
    <div className="space-y-6">
      {!me.company.verified && (
        <Notice tone="warn">
          Your company is not verified yet. You can create keys now, but the API will only let you
          issue letters once Robin has verified your company.
        </Notice>
      )}

      {newKey && (
        <section className="ai-card vf-card-glow ai-pop-in relative overflow-hidden border-emerald-300 p-5 sm:p-6">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-emerald-300/30 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <span className="vf-badge-pop grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-emerald-500 to-emerald-400 text-white shadow-[0_10px_24px_rgba(16,185,129,0.45)]">
              <Check className="size-6" strokeWidth={3} />
            </span>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-emerald-900">Key created: {newKey.name}</h2>
                <p className="mt-0.5 text-sm text-emerald-800">
                  Copy this key now and keep it secret. For your safety it is shown only once, and
                  Robin cannot show it again.
                </p>
              </div>
              <code className="block break-all rounded-xl border border-emerald-300 bg-white px-3 py-2.5 font-mono text-xs text-slate-900">
                {newKey.key}
              </code>
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => void copyKey()} className="ai-cta ai-cta--go h-10 px-5">
                  <span className="inline-flex items-center gap-2">
                    {copied ? <Check key="ok" className="vf-check-pop size-4" strokeWidth={3} /> : <Copy className="size-4" />}
                    {copied ? "Copied!" : "Copy key"}
                  </span>
                </Button>
                <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => setNewKey(null)}>
                  I have saved it
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      <StepCard
        n={1}
        title="Create a key"
        description={`Give it a name that tells you where it is used, for example "HR system". You can have up to ${MAX_ACTIVE} active keys.`}
        done={activeCount > 0}
        delay={80}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field className="min-w-60 flex-1">
              <Label htmlFor="keyName">Key name</Label>
              <Input
                id="keyName"
                className={AI_FIELD}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="HR system"
                maxLength={60}
                disabled={busy}
                required
              />
            </Field>
            <Button type="submit" disabled={busy || limitReached} className="ai-cta px-6">
              {busy ? <Thinking text="Working" /> : "Create key"}
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Active keys</span>
              <span className="tabular-nums">
                {activeCount} of {MAX_ACTIVE}
              </span>
            </div>
            <QuotaBar used={activeCount} limit={MAX_ACTIVE} />
          </div>

          {limitReached && (
            <Notice tone="info">You have reached the limit of {MAX_ACTIVE} active keys. Revoke one to create another.</Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}
        </form>
      </StepCard>

      <StepCard n={2} title={`Your keys (${keys.length})`} description="Revoking a key stops any software using it right away." delay={160}>
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading keys">
            <div className="ai-skeleton h-20" />
            <div className="ai-skeleton h-20" />
          </div>
        ) : keys.length === 0 ? (
          <EmptyState icon={KeyRound}>No API keys yet. Create your first key above.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {keys.map((k, i) => {
              const asking = confirmId === k.id;
              return (
                <li
                  key={k.id}
                  className={`api-row vf-row rounded-2xl border bg-white p-4 ${k.revokedAt ? "border-slate-200 opacity-70" : "border-robin-navy/10"}`}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-full ${
                          k.revokedAt ? "bg-slate-100 text-slate-400" : "bg-robin-blue/10 text-robin-blue"
                        }`}
                      >
                        <KeyRound className="size-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-robin-navy">{k.name}</span>
                          <StatusPill tone={k.revokedAt ? "off" : "ok"}>{k.revokedAt ? "Revoked" : "Active"}</StatusPill>
                        </div>
                        <p className="font-mono text-xs text-slate-600">{k.prefix}…••••••••</p>
                        <div className="flex flex-wrap gap-1.5">
                          {k.scopes.map((s) => (
                            <span key={s} className="rounded-full bg-robin-blue/10 px-2.5 py-0.5 text-[11px] font-medium text-robin-navy">
                              {s}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-slate-500">
                          Created {formatDate(k.createdAt)}
                          {k.createdBy ? ` by ${k.createdBy}` : ""} · Last used {formatDate(k.lastUsedAt)}
                          {k.revokedAt ? ` · Revoked ${formatDate(k.revokedAt)}` : ""}
                        </p>
                      </div>
                    </div>
                    {!k.revokedAt && !asking && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setConfirmId(k.id)}
                        className="h-9 rounded-full border-red-200 px-4 text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        Revoke
                      </Button>
                    )}
                  </div>

                  {asking && (
                    <div className="vf-fade mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3">
                      <p className="text-sm text-red-800">
                        Revoke &quot;{k.name}&quot;? Any software using this key will stop working immediately.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRevoke(k)}
                          className="h-9 rounded-full bg-linear-to-r from-red-700 to-red-500 px-4 text-white shadow-[0_8px_20px_rgba(239,68,68,0.35)] hover:opacity-90"
                        >
                          {busy ? "Revoking…" : "Yes, revoke"}
                        </Button>
                        <Button type="button" variant="outline" disabled={busy} className={AI_OUTLINE} onClick={() => setConfirmId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </StepCard>

      <StepCard
        n={3}
        title="How to use a key"
        description="Send the key in the Authorization header of every request to the Robin API."
        delay={240}
      >
        <div className="space-y-3">
          <CodeBlock title="Terminal">{`curl https://YOUR-ROBIN-DOMAIN/api/v1/me \\
  -H "Authorization: Bearer rbn_YOUR_KEY"`}</CodeBlock>
          <p className="text-xs text-slate-500">
            Never put a key in website code that visitors can see, and never share it in chats or
            screenshots. If a key is exposed, revoke it here and create a new one.
          </p>
        </div>
      </StepCard>
    </div>
  );
}
