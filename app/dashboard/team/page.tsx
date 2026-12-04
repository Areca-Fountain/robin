"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Lock, Trash2, UserPlus, Users, UsersRound } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AI_OUTLINE,
  EmptyState,
  Field,
  Notice,
  PageHero,
  StatusPill,
  Thinking,
} from "@/components/dashboard/ai-ui";
import { SettingsSection } from "@/components/dashboard/settings-ui";

interface Member {
  id: string;
  email: string;
  role: "secondary" | "team";
  createdAt: string;
}

export default function TeamPage() {
  const { me, authFetch } = useCompany();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reloadTeam = useCallback(async () => {
    try {
      const res = await authFetch("/api/team", { action: "list" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load team.");
      setMembers((data.members as Member[]).filter((m) => m.role === "team"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load team.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const res = await authFetch("/api/team", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load team.");
        setMembers((data.members as Member[]).filter((m) => m.role === "team"));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load team.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, [authFetch]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await authFetch("/api/team", {
        action: "add",
        role: "team",
        email,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not add member.");
      setEmail("");
      await reloadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add member.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(id: string) {
    setBusy(true);
    setError("");
    try {
      const res = await authFetch("/api/team", { action: "remove", id });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not remove member.");
      await reloadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove member.");
    } finally {
      setBusy(false);
    }
  }

  if (!me) return null;

  if (me.role === "team") {
    return (
      <div className="space-y-6">
        <PageHero
          icon={Users}
          title="Assign Team"
          subtitle="Add HR staff or coordinators so they can create formats and issue service letters."
        />
        <SettingsSection icon={Lock} title="Restricted" tone="warn" delay={90}>
          <Notice tone="info">
            Only the primary and secondary accounts can manage team members.
          </Notice>
        </SettingsSection>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={Users}
        title="Assign Team"
        subtitle="Add HR staff or coordinators by their Google email so they can create formats and issue service letters."
      />

      <SettingsSection
        icon={UserPlus}
        title="Add team member"
        description="Team members can manage formats and issue letters, but cannot change account settings or manage the team."
        delay={90}
      >
        <div className="space-y-4">
          <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
            <Field className="min-w-60 flex-1">
              <Label htmlFor="teamEmail">Member Gmail address</Label>
              <Input
                id="teamEmail"
                type="email"
                className={AI_FIELD}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr.staff@gmail.com"
                disabled={busy}
                required
              />
            </Field>
            <Button type="submit" disabled={busy} className={`ai-cta px-6 ${busy ? "ai-cta--busy" : ""}`}>
              {busy ? (
                <Thinking text="Adding" />
              ) : (
                <span className="inline-flex items-center gap-2">
                  <UserPlus className="size-4" aria-hidden />
                  Add member
                </span>
              )}
            </Button>
          </form>
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </SettingsSection>

      <SettingsSection
        icon={UsersRound}
        title={`Team members (${members.length})`}
        description="People who can issue letters and manage formats for your company."
        delay={180}
      >
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading team">
            <div className="ai-skeleton h-16" />
            <div className="ai-skeleton h-16" />
          </div>
        ) : members.length === 0 ? (
          <EmptyState icon={Users}>No team members added yet. Add an HR teammate above to get started.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {members.map((m, i) => (
              <li
                key={m.id}
                className="api-row vf-row flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-robin-navy/10 bg-white p-3 pr-4"
                style={{ "--i": i } as React.CSSProperties}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white">
                    {m.email.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold text-robin-navy">{m.email}</p>
                    <div className="mt-1">
                      <StatusPill tone="ok">Team</StatusPill>
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleRemove(m.id)}
                  className={`${AI_OUTLINE} border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700`}
                >
                  <Trash2 className="size-4" aria-hidden />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
    </div>
  );
}
