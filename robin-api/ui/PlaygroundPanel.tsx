"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  CodeBlock,
  Field,
  Notice,
  StatusPill,
  StepCard,
  Thinking,
} from "@/components/dashboard/ai-ui";
import { ENDPOINTS } from "@/robin-api/spec";

interface Result {
  status: number;
  ms: number;
  rateRemaining: string | null;
  full: string;
  shown: string;
}

/** Long values (the PDF, the transaction) are cut for display. Copy keeps everything. */
function shorten(value: unknown): unknown {
  if (typeof value === "string") return value.length > 160 ? `${value.slice(0, 120)}… (${value.length} characters)` : value;
  if (Array.isArray(value)) return value.map(shorten);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shorten(v)]));
  }
  return value;
}

function MethodPill({ method }: { method: string }) {
  return (
    <span
      className={`inline-flex h-11 shrink-0 items-center rounded-xl px-3 text-xs font-bold tracking-wide ${
        method === "GET" ? "bg-emerald-100 text-emerald-800" : "bg-robin-blue/15 text-robin-navy"
      }`}
    >
      {method}
    </span>
  );
}

export default function PlaygroundPanel() {
  const [apiKey, setApiKey] = useState("");
  const [endpointId, setEndpointId] = useState(ENDPOINTS[0].id);
  const endpoint = ENDPOINTS.find((e) => e.id === endpointId) ?? ENDPOINTS[0];
  const [path, setPath] = useState(ENDPOINTS[0].path);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  function pick(id: string) {
    const e = ENDPOINTS.find((x) => x.id === id) ?? ENDPOINTS[0];
    setEndpointId(e.id);
    setPath(e.path);
    setBody(e.exampleBody ? JSON.stringify(e.exampleBody, null, 2) : "");
    setResult(null);
    setError("");
  }

  async function send() {
    setError("");
    setResult(null);
    if (!/^rbn_[A-Za-z0-9_-]{40}$/.test(apiKey.trim())) {
      setError("Paste a full API key (it starts with rbn_ and is 44 characters long).");
      return;
    }
    if (path.includes("{")) {
      setError("Replace {id} in the path with a real letter id.");
      return;
    }
    let payload: string | undefined;
    if (endpoint.method === "POST") {
      try {
        payload = JSON.stringify(JSON.parse(body || "{}"));
      } catch {
        setError("The request body is not valid JSON.");
        return;
      }
    }

    setBusy(true);
    const started = performance.now();
    try {
      const res = await fetch(path, {
        method: endpoint.method,
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          ...(payload ? { "Content-Type": "application/json" } : {}),
        },
        body: payload,
      });
      const text = await res.text();
      let shown = text;
      let full = text;
      try {
        const json = JSON.parse(text);
        full = JSON.stringify(json, null, 2);
        shown = JSON.stringify(shorten(json), null, 2);
      } catch {
        /* not JSON: show as it is */
      }
      setResult({
        status: res.status,
        ms: Math.round(performance.now() - started),
        rateRemaining: res.headers.get("x-ratelimit-remaining"),
        full,
        shown,
      });
    } catch {
      setError("The request could not be sent. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  const statusTone = result ? (result.status >= 500 ? "bad" : result.status >= 400 ? "wait" : "ok") : "off";

  return (
    <div className="space-y-6">
      <Notice tone="warn">
        This sends real calls. Preparing a letter only makes a draft: nothing goes on the blockchain until your wallet
        signs and submits the transaction. The key is kept in this page only and is never saved.
      </Notice>

      <StepCard n={1} title="Request" description={endpoint.description} done={!!result} delay={60}>
        <div className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <Field>
              <Label htmlFor="pgKey">API key</Label>
              <Input
                id="pgKey"
                className={AI_FIELD}
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="rbn_…"
              />
            </Field>

            <Field>
              <Label htmlFor="pgEndpoint">Endpoint</Label>
              <select id="pgEndpoint" value={endpointId} onChange={(e) => pick(e.target.value)} className={`${AI_FIELD} w-full`}>
                {ENDPOINTS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.method} {e.path} — {e.summary}
                  </option>
                ))}
              </select>
            </Field>

            <Field>
              <Label htmlFor="pgPath">Path</Label>
              <div className="flex items-center gap-2">
                <MethodPill method={endpoint.method} />
                <Input id="pgPath" value={path} onChange={(e) => setPath(e.target.value)} className={`${AI_FIELD} font-mono text-xs`} />
              </div>
              {endpoint.path.includes("{id}") && (
                <p className="text-xs text-slate-500">Replace {"{id}"} with a letter id (you can add ?limit=5 style queries too).</p>
              )}
            </Field>

            {endpoint.method === "POST" && (
              <Field>
                <Label htmlFor="pgBody">JSON body</Label>
                <textarea
                  id="pgBody"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  className={`${AI_FIELD} ai-field--area w-full font-mono text-xs`}
                />
              </Field>
            )}
          </fieldset>

          <Button onClick={() => void send()} disabled={busy} className={`ai-cta px-8 ${busy ? "ai-cta--busy" : ""}`}>
            {busy ? (
              <Thinking text="Sending" />
            ) : (
              <span className="inline-flex items-center gap-2">
                <Send className="size-4" aria-hidden />
                Send
              </span>
            )}
          </Button>

          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </StepCard>

      {result && (
        <section className="ai-card ai-pop-in p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-robin-navy">Response</h2>
            <StatusPill tone={statusTone}>{result.status}</StatusPill>
            <span className="text-xs text-slate-500">
              {result.ms} ms{result.rateRemaining !== null ? ` · ${result.rateRemaining} calls left this minute` : ""}
            </span>
          </div>
          <div className="mt-4">
            <CodeBlock title="response.json" copyText={result.full} className="max-h-96">
              {result.shown}
            </CodeBlock>
          </div>
        </section>
      )}
    </div>
  );
}
