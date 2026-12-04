"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  BadgeCheck,
  Eye,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Pencil,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AI_OUTLINE,
  Field,
  LoadingCards,
  Notice,
  PageHero,
  StatusPill,
  Thinking,
} from "@/components/dashboard/ai-ui";
import {
  MAX_BODY_LENGTH,
  PLACEHOLDERS,
  STARTER_BODY,
  validateFormat,
} from "@/lib/letter-format";
import {
  MAX_LETTERHEAD_BYTES,
  openDocument,
  uploadDocument,
} from "@/lib/documents-client";
import { cn } from "@/lib/utils";

interface Format {
  id: string;
  name: string;
  body: string;
  signerName: string;
  signerTitle: string;
  status: "Draft" | "Generated";
  updatedAt: string;
}

/** Round icon bubble used in section headers and list rows. */
function IconBubble({ icon: Icon, className }: { icon: typeof FileText; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-robin-blue/10 text-robin-blue transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/row:scale-110 group-hover/row:-rotate-6",
        className,
      )}
      aria-hidden
    >
      <Icon className="size-[18px]" />
    </span>
  );
}

export default function FormatsPage() {
  const { me, authFetch, refresh } = useCompany();
  const [formats, setFormats] = useState<Format[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState("");

  // Multiple Letterheads state
  const letterheadInputRef = useRef<HTMLInputElement | null>(null);
  const [addingLetterhead, setAddingLetterhead] = useState(false);
  const [newLetterheadName, setNewLetterheadName] = useState("");
  const [newLetterheadFile, setNewLetterheadFile] = useState<File | null>(null);
  const [letterheadBusy, setLetterheadBusy] = useState(false);

  // Editor
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [signerName, setSignerName] = useState("");
  const [signerTitle, setSignerTitle] = useState("");

  const reloadFormats = useCallback(async () => {
    try {
      const res = await authFetch("/api/formats", { action: "list" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load formats.");
      setFormats(data.formats as Format[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load formats.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const res = await authFetch("/api/formats", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load formats.");
        setFormats(data.formats as Format[]);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load formats.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, [authFetch]);

  function handleSelectLetterheadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file (.pdf) for your letterhead.");
      return;
    }
    if (file.size > MAX_LETTERHEAD_BYTES) {
      setError("Letterhead PDF exceeds the 500 KB maximum limit. Please compress the PDF and try again.");
      return;
    }

    setNewLetterheadFile(file);
    if (!newLetterheadName.trim()) {
      const baseName = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
      setNewLetterheadName(baseName.slice(0, 60));
    }
  }

  async function handleSaveLetterhead(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    const trimmedName = newLetterheadName.trim();
    if (!trimmedName) {
      setError("Please enter a name for this letterhead.");
      return;
    }
    if (!newLetterheadFile) {
      setError("Please choose a PDF file (max 500 KB) for this letterhead.");
      return;
    }

    setLetterheadBusy(true);
    try {
      const path = await uploadDocument(newLetterheadFile, "company-letterheads");
      const res = await authFetch("/api/company/letterhead", {
        action: "save",
        name: trimmedName,
        path,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save letterhead.");

      setNewLetterheadName("");
      setNewLetterheadFile(null);
      setAddingLetterhead(false);
      setMessage(`Letterhead "${trimmedName}" added. You can select it when issuing letters.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload letterhead.");
    } finally {
      setLetterheadBusy(false);
    }
  }

  async function handleDeleteLetterhead(itemId: string, itemName: string) {
    if (!window.confirm(`Delete the letterhead "${itemName}"?`)) {
      return;
    }
    setError("");
    setMessage("");
    setLetterheadBusy(true);
    try {
      const res = await authFetch("/api/company/letterhead", { action: "delete", id: itemId });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not delete letterhead.");

      setMessage(`Letterhead "${itemName}" deleted.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete letterhead.");
    } finally {
      setLetterheadBusy(false);
    }
  }

  function openEditor(f?: Format) {
    setError("");
    setMessage("");
    setId(f?.id ?? "");
    setName(f?.name ?? "");
    setBody(f?.body ?? STARTER_BODY);
    setSignerName(f?.signerName ?? me?.company.name ?? "");
    setSignerTitle(f?.signerTitle ?? "");
    setEditing(true);
  }

  /** Drops {{placeholder}} into the letter text at the cursor. */
  function insertPlaceholder(key: string) {
    const token = `{{${key}}}`;
    const el = bodyRef.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + token + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function call(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await authFetch("/api/formats", { action, ...extra });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const problem = validateFormat({ name, body, signerName, signerTitle });
    if (problem) {
      setError(problem);
      return;
    }
    const data = await call("save", { id, name, body, signerName, signerTitle });
    if (data) {
      setEditing(false);
      setMessage("Format saved as a draft. Press Generate to make it ready for issuing.");
      await reloadFormats();
      await refresh();
    }
  }

  async function handleGenerate(f: Format) {
    setBusyId(f.id);
    const data = await call("generate", { id: f.id });
    if (data) {
      setMessage(`"${f.name}" is ready. It now appears in Issue Service Letter.`);
      await reloadFormats();
      await refresh();
    }
    setBusyId("");
  }

  async function handleDelete(f: Format) {
    if (!window.confirm(`Delete the format "${f.name}"? Letters already issued are not affected.`)) return;
    const data = await call("delete", { id: f.id });
    if (data) {
      await reloadFormats();
      await refresh();
    }
  }

  const letterheads = me?.company.letterheads ?? [];
  const readyCount = formats.filter((f) => f.status === "Generated").length;
  const bodyPct = Math.min(100, (body.length / MAX_BODY_LENGTH) * 100);
  const bodyOver = body.length > MAX_BODY_LENGTH;
  const bodyNear = !bodyOver && bodyPct >= 85;

  const stats = [
    { icon: LayoutTemplate, label: "Formats", value: formats.length, hint: "Letter wordings you created" },
    { icon: BadgeCheck, label: "Ready to issue", value: readyCount, hint: "Generated and available" },
    { icon: ImageIcon, label: "Letterheads", value: letterheads.length, hint: "PDF headers on file" },
  ];

  return (
    <div className="space-y-6">
      <PageHero
        icon={LayoutTemplate}
        title="Manage Formats"
        subtitle="Create the wording of your service letters once. Press Generate to make a format available in Issue Service Letter."
        actions={
          !editing && (
            <Button type="button" onClick={() => openEditor()} className="ai-cta w-full gap-2 px-6 sm:w-auto">
              <Plus className="size-4" aria-hidden />
              New format
            </Button>
          )
        }
      />

      {!editing && (
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.map(({ icon: Icon, label, value, hint }, i) => (
            <div
              key={label}
              className="db-card anim-rise flex items-center gap-3 rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md"
              style={{ "--delay": `${80 + i * 80}ms` } as CSSProperties}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-white shadow-[0_6px_16px_rgba(0,136,235,0.35)]">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none tabular-nums text-robin-navy">
                  {loading ? "–" : value}
                </p>
                <p className="mt-1 text-sm font-semibold text-robin-navy">{label}</p>
                <p className="truncate text-xs text-slate-500">{hint}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {message && <Notice tone="ok">{message}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {/* COMPANY LETTERHEADS (multiple named PDFs, max 500 KB each) */}
      {!editing && (
        <section className="ai-card anim-rise p-5 sm:p-6" style={{ "--delay": "260ms" } as CSSProperties}>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-4">
              <IconBubble icon={ImageIcon} className="group-hover/row:scale-100 group-hover/row:rotate-0" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-robin-navy">Company Letterheads (PDF)</h2>
                <p className="mt-0.5 max-w-xl text-sm text-slate-500">
                  Upload single-page A4 PDF letterheads with custom names. Letter content is automatically centered
                  inside the safe middle area.{" "}
                  <strong className="font-semibold text-robin-navy">Max size: 500 KB each.</strong>
                </p>
              </div>
            </div>
            {!addingLetterhead && (
              <Button
                type="button"
                variant="outline"
                disabled={letterheadBusy}
                onClick={() => {
                  setError("");
                  setMessage("");
                  setAddingLetterhead(true);
                }}
                className={cn(AI_OUTLINE, "gap-2")}
              >
                <Plus className="size-4" aria-hidden />
                Add Letterhead
              </Button>
            )}
          </header>

          <div className="mt-5 space-y-4">
            {addingLetterhead && (
              <form
                onSubmit={handleSaveLetterhead}
                className="vf-fade space-y-4 rounded-2xl border border-robin-blue/20 bg-robin-blue/5 p-4 sm:p-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <Label htmlFor="lhName" className="text-robin-navy">Letterhead Name *</Label>
                    <Input
                      id="lhName"
                      className={AI_FIELD}
                      value={newLetterheadName}
                      onChange={(e) => setNewLetterheadName(e.target.value)}
                      maxLength={60}
                      placeholder="e.g. Head Office Letterhead"
                      disabled={letterheadBusy}
                      required
                    />
                  </Field>
                  <Field>
                    <Label className="text-robin-navy">Letterhead PDF (Max 500 KB) *</Label>
                    <input
                      ref={letterheadInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={handleSelectLetterheadFile}
                      disabled={letterheadBusy}
                    />
                    <button
                      type="button"
                      disabled={letterheadBusy}
                      onClick={() => letterheadInputRef.current?.click()}
                      className={cn(
                        "group/drop flex h-11 w-full items-center gap-3 rounded-[0.9rem] border border-dashed px-3 text-left text-sm transition-all duration-300 disabled:opacity-60",
                        newLetterheadFile
                          ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                          : "border-robin-navy/25 bg-white text-slate-600 hover:border-robin-blue hover:bg-white hover:shadow-[0_8px_22px_rgba(0,136,235,0.12)]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/drop:-translate-y-0.5",
                          newLetterheadFile ? "bg-emerald-500 text-white" : "bg-robin-blue/10 text-robin-blue",
                        )}
                        aria-hidden
                      >
                        {newLetterheadFile ? <FileText className="size-4" /> : <Upload className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {newLetterheadFile
                          ? `${newLetterheadFile.name} (${Math.ceil(newLetterheadFile.size / 1024)} KB)`
                          : "Choose PDF file"}
                      </span>
                      {newLetterheadFile && (
                        <span className="shrink-0 text-xs font-semibold text-emerald-700">Change</span>
                      )}
                    </button>
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="submit"
                    disabled={letterheadBusy || !newLetterheadFile || !newLetterheadName.trim()}
                    className={cn("ai-cta px-6", letterheadBusy && "ai-cta--busy")}
                  >
                    {letterheadBusy ? <Thinking text="Uploading" /> : "Save Letterhead"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={letterheadBusy}
                    className={AI_OUTLINE}
                    onClick={() => {
                      setAddingLetterhead(false);
                      setNewLetterheadName("");
                      setNewLetterheadFile(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            {letterheads.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-robin-navy/15 px-4 py-8 text-center text-sm text-slate-500">
                No letterheads uploaded yet. Letters will use the default Robin header until you add one.
              </p>
            ) : (
              <div className="space-y-2">
                {letterheads.map((lh, idx) => (
                  <div
                    key={lh.id}
                    className="vf-row group/row flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-robin-navy/10 bg-white/70 px-4 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/40 hover:bg-white hover:shadow-[0_10px_26px_rgba(15,61,138,0.10)]"
                    style={{ "--i": Math.min(idx, 12) } as CSSProperties}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <IconBubble icon={FileText} />
                      <span className="truncate text-sm font-medium text-slate-900">{lh.name}</span>
                      <span className="rounded-full bg-robin-navy/5 px-2 py-0.5 font-mono text-xs text-slate-500">
                        PDF
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={letterheadBusy}
                        className="h-8 gap-1.5 rounded-full border-robin-navy/20 px-4 text-robin-navy hover:bg-robin-blue/10"
                        onClick={() => void openDocument(lh.path, (msg) => setError(msg))}
                      >
                        <Eye className="size-3.5" aria-hidden />
                        Preview
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={letterheadBusy}
                        className="h-8 gap-1.5 rounded-full border-red-200 px-4 text-red-700 hover:bg-red-50"
                        onClick={() => void handleDeleteLetterhead(lh.id, lh.name)}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* EDITOR */}
      {editing && (
        <form onSubmit={handleSave} className="vf-fade">
          <section className="ai-card anim-rise relative overflow-hidden p-5 sm:p-6">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-sky-300/25 blur-3xl"
            />
            <header className="relative flex items-start gap-4">
              <span className="ai-num">
                <PenLine className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-robin-navy">{id ? "Edit format" : "New format"}</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Type the letter text and use placeholders. Robin fills them in for each employee. Use English
                  letters only.
                </p>
              </div>
            </header>

            <div className="relative mt-5 space-y-5">
              <Field>
                <Label htmlFor="name" className="text-robin-navy">Format name *</Label>
                <Input
                  id="name"
                  className={AI_FIELD}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Standard service letter"
                  required
                />
              </Field>

              <Field>
                <Label htmlFor="body" className="text-robin-navy">Letter text *</Label>
                <textarea
                  id="body"
                  ref={bodyRef}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={9}
                  className={`${AI_FIELD} ai-field--area w-full font-mono`}
                />
                <div className="space-y-1.5 pt-1">
                  <div className="h-1.5 overflow-hidden rounded-full bg-robin-navy/10">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        bodyOver
                          ? "bg-red-500"
                          : bodyNear
                            ? "bg-amber-500"
                            : "bg-linear-to-r from-robin-navy to-robin-blue",
                      )}
                      style={{ width: `${bodyPct}%` }}
                    />
                  </div>
                  <p className={cn("text-xs tabular-nums", bodyOver ? "font-semibold text-red-600" : "text-slate-500")}>
                    {body.length} / {MAX_BODY_LENGTH} characters. A new line starts a new paragraph.
                  </p>
                </div>
              </Field>

              <div className="rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-robin-navy">
                  <Sparkles className="size-4 text-robin-blue" aria-hidden />
                  Placeholders you can use
                  <span className="text-xs font-normal text-slate-500">Click one to insert it at the cursor</span>
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {PLACEHOLDERS.map((p, i) => (
                    <li key={p.key} className="vf-row" style={{ "--i": i } as CSSProperties}>
                      <button
                        type="button"
                        onClick={() => insertPlaceholder(p.key)}
                        className="group/chip flex w-full items-center gap-2.5 rounded-xl border border-robin-navy/10 bg-white px-3 py-2 text-left text-xs text-slate-600 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/50 hover:shadow-[0_8px_20px_rgba(0,136,235,0.14)] active:scale-[0.98]"
                      >
                        <code className="rounded-md bg-robin-navy/5 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-robin-navy transition-colors group-hover/chip:bg-robin-blue group-hover/chip:text-white">{`{{${p.key}}}`}</code>
                        <span className="min-w-0 flex-1">{p.label}</span>
                        <Plus className="size-3.5 shrink-0 text-robin-blue opacity-0 transition-opacity duration-300 group-hover/chip:opacity-100" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="signerName" className="text-robin-navy">Signed by (name) *</Label>
                  <Input
                    id="signerName"
                    className={AI_FIELD}
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    maxLength={80}
                    required
                  />
                </Field>
                <Field>
                  <Label htmlFor="signerTitle" className="text-robin-navy">Title *</Label>
                  <Input
                    id="signerTitle"
                    className={AI_FIELD}
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Head of HR"
                    required
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={busy} className={cn("ai-cta px-8", busy && "ai-cta--busy")}>
                  {busy ? <Thinking text="Saving" /> : "Save format"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(false)}
                  disabled={busy}
                  className={AI_OUTLINE}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </section>
        </form>
      )}

      {/* FORMAT LIST */}
      {!editing && (
        <div className="space-y-3">
          {loading ? (
            <LoadingCards />
          ) : formats.length === 0 ? (
            <section className="ai-card anim-rise flex flex-col items-center gap-3 border-dashed px-6 py-10 text-center">
              <span className="vf-bob flex size-14 items-center justify-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]">
                <LayoutTemplate className="size-6" aria-hidden />
              </span>
              <p className="text-base font-semibold text-robin-navy">No formats yet</p>
              <p className="max-w-sm text-sm text-slate-500">
                Press <strong className="text-robin-navy">New format</strong> to start with a ready-made text.
              </p>
              <Button type="button" onClick={() => openEditor()} className="ai-cta mt-1 gap-2 px-6">
                <Plus className="size-4" aria-hidden />
                New format
              </Button>
            </section>
          ) : (
            formats.map((f, idx) => (
              <article
                key={f.id}
                className="vf-row group/row db-card rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md"
                style={{ "--i": Math.min(idx, 12) } as CSSProperties}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <IconBubble icon={FileText} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-robin-navy">{f.name}</p>
                      <p className="text-xs text-slate-500">
                        Updated {new Date(f.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusPill tone={f.status === "Generated" ? "ok" : "off"}>
                      {f.status === "Generated" ? "Ready" : "Draft"}
                    </StatusPill>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {f.status === "Draft" && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGenerate(f)}
                        className={cn("ai-cta ai-cta--go gap-2 px-5", busyId === f.id && "ai-cta--busy")}
                      >
                        {busyId === f.id ? (
                          <Thinking text="Generating" />
                        ) : (
                          <>
                            <Sparkles className="size-4" aria-hidden />
                            Generate
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => openEditor(f)}
                      className="h-10 gap-1.5 rounded-full border-robin-navy/20 px-4 text-robin-navy hover:bg-robin-blue/10"
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleDelete(f)}
                      className="h-10 gap-1.5 rounded-full border-red-200 px-4 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      Delete
                    </Button>
                  </div>
                </div>

                <p className="mt-4 line-clamp-3 whitespace-pre-line rounded-2xl border border-robin-navy/10 bg-white px-4 py-3 text-sm leading-relaxed text-slate-600 transition-colors duration-300 group-hover/row:border-robin-blue/30">
                  {f.body}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <PenLine className="size-3.5 text-robin-blue" aria-hidden />
                  Signed by <span className="font-medium text-slate-700">{f.signerName}</span>, {f.signerTitle}
                </p>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
