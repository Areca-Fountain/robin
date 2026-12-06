"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { PrivateOverview } from "@/components/dashboard/PrivateLettersCard";
import AnalyticsOverview from "@/components/dashboard/AnalyticsOverview";
import { Panel } from "@/components/dashboard/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { walletKey } from "@/lib/wallet-key";
import { SkeletonList } from "@/components/loaders";

interface TeamMember {
  id: string;
  email: string;
  role: "secondary" | "team";
  createdAt: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function AnalyticsPage() {
  const { me, authFetch, refresh } = useCompany();

  // Employee History Search, Status & Revoke states
  const [searchQuery, setSearchQuery] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [revokeMessage, setRevokeMessage] = useState("");
  const [revokeError, setRevokeError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Team Members states
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [addingMember, setAddingMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamMessage, setTeamMessage] = useState("");
  const [teamError, setTeamError] = useState("");

  const canManageTeam = me?.role === "primary" || me?.role === "secondary";

  const loadTeamMembers = useCallback(async () => {
    try {
      const res = await authFetch("/api/team", { action: "list" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.members)) {
        setMembers(
          (data.members as TeamMember[]).filter((m) => m.role === "team")
        );
      }
    } catch {
      // ignore
    } finally {
      setTeamLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active || !canManageTeam) return;
      await loadTeamMembers();
    }
    void init();
    return () => {
      active = false;
    };
  }, [canManageTeam, loadTeamMembers]);

  const filteredHistory = useMemo(() => {
    const list = me?.recent ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.employeeName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [me?.recent, searchQuery]);

  async function handleCopyLetterId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleToggleWorkStatus(
    letterId: string,
    employeeName: string,
    currentStatus?: string | null
  ) {
    const nextStatus = currentStatus === "active" ? "resigned" : "active";
    setRevokeError("");
    setRevokeMessage("");
    setUpdatingStatusId(letterId);

    try {
      const res = await authFetch("/api/letters/work-status", {
        letterId,
        workStatus: nextStatus,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not update work status.");

      setRevokeMessage(
        `Updated ${employeeName}'s employment status to ${nextStatus === "active" ? "Active" : "Resigned"}.`
      );
      await refresh();
    } catch (err) {
      setRevokeError(err instanceof Error ? err.message : "Failed to update work status.");
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleRevokeFromRow(letterId: string, employeeName: string) {
    if (!me) return;
    if (
      !window.confirm(
        `Revoke the service letter for "${employeeName}" (${letterId})?\n\nThis spends the letter's record in the Robin contract and cannot be undone.`
      )
    ) {
      return;
    }

    setRevokeError("");
    setRevokeMessage("");
    setRevokingId(letterId);

    try {
      // 1. Find the letter's registry UTxO
      const res = await fetch(`/api/letters/utxo?letterId=${letterId}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not find this letter.");
      if (data.spent) {
        await authFetch("/api/letters/mark-revoked", { letterId });
        await refresh();
        throw new Error("This letter has already been revoked.");
      }

      // 2. Connect company wallet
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

      // 3. Sign & send revoke tx on-chain
      const { revokeLetterOnChain } = await import("@/lib/letter-tx");
      const revokeTxHash = await revokeLetterOnChain(wallet, {
        txHash: data.txHash,
        outputIndex: data.outputIndex,
        amount: data.amount,
      });

      // 4. Mark revoked in DB and refresh dashboard
      const markRes = await authFetch("/api/letters/mark-revoked", {
        letterId,
        revokeTxHash: typeof revokeTxHash === "string" ? revokeTxHash : "",
      });
      const markData = await markRes.json().catch(() => ({}));
      if (!markRes.ok) {
        throw new Error(markData.error ?? "Could not mark letter as revoked in database.");
      }

      setRevokeMessage(
        `Revoke transaction sent for ${employeeName}. It shows as revoked on Cardano within a minute.`
      );
      await refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/declin|reject|cancel|denied/i.test(message)) {
        setRevokeError("You cancelled the request in Lace. Nothing was sent.");
      } else {
        setRevokeError(message);
      }
    } finally {
      setRevokingId(null);
    }
  }

  async function handleAddTeamMember(e: React.FormEvent) {
    e.preventDefault();
    const email = newMemberEmail.trim().toLowerCase();
    if (!email) return;

    setTeamError("");
    setTeamMessage("");
    setTeamBusy(true);

    try {
      const res = await authFetch("/api/team", {
        action: "add",
        email,
        role: "team",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not add team member.");

      setNewMemberEmail("");
      setAddingMember(false);
      setTeamMessage(`Added ${email} to your team.`);
      await loadTeamMembers();
      await refresh();
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : "Failed to add team member.");
    } finally {
      setTeamBusy(false);
    }
  }

  async function handleRemoveTeamMember(member: TeamMember) {
    if (!window.confirm(`Remove ${member.email} from your team?`)) return;

    setTeamError("");
    setTeamMessage("");
    setTeamBusy(true);

    try {
      const res = await authFetch("/api/team", {
        action: "remove",
        id: member.id,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not remove team member.");

      setTeamMessage(`Removed ${member.email} from your team.`);
      await loadTeamMembers();
      await refresh();
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : "Failed to remove team member.");
    } finally {
      setTeamBusy(false);
    }
  }

  if (!me) return null;

  return (
    <div className="space-y-5">
      <AnalyticsOverview me={me} />

      {/* EMPLOYEE HISTORY SECTION */}
      <Panel delay={360} className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-robin-navy">Employee history</h2>
            <p className="text-sm text-slate-500">
              Search by employee name or unique letter ID, update work status, verify, or revoke letters.
            </p>
          </div>
          {me.recent.length > 0 && (
            <div className="w-full sm:w-72">
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or Letter ID…"
                className="h-10 rounded-full border-robin-navy/15 bg-white px-4"
              />
            </div>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {revokeMessage && (
            <p className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {revokeMessage}
            </p>
          )}
          {revokeError && (
            <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {revokeError}
            </p>
          )}

          {me.recent.length === 0 ? (
            <p className="text-sm text-slate-500">
              No letters yet.{" "}
              <Link href="/dashboard/issue" className="font-medium text-robin-blue underline">
                Issue the first one
              </Link>
              .
            </p>
          ) : filteredHistory.length === 0 ? (
            <p className="text-sm text-slate-500">
              No matching records found for &quot;{searchQuery}&quot;.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-semibold">Letter ID</th>
                    <th className="py-2 pr-4 font-semibold">Employee</th>
                    <th className="py-2 pr-4 font-semibold">Position</th>
                    <th className="py-2 pr-4 font-semibold">Work Status</th>
                    <th className="py-2 pr-4 font-semibold">Issued</th>
                    <th className="py-2 pr-4 font-semibold">Check</th>
                    <th className="py-2 text-right font-semibold">Cancel</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((l, idx) => (
                    <tr
                      key={l.id}
                      className="vf-row border-t border-robin-navy/10 transition-colors hover:bg-robin-blue/5"
                      style={{ "--i": Math.min(idx, 12) } as React.CSSProperties}
                    >
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <span title={l.id}>{l.id.slice(0, 8)}…</span>
                          <button
                            type="button"
                            onClick={() => void handleCopyLetterId(l.id)}
                            className="rounded-full border border-robin-navy/15 bg-white px-2 py-0.5 font-sans text-[11px] text-robin-navy transition-colors hover:bg-robin-blue/10"
                            title="Copy full Letter ID"
                          >
                            {copiedId === l.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">{l.employeeName}</td>
                      <td className="py-3 pr-4 text-slate-600">{l.position ?? "-"}</td>
                      <td className="py-3 pr-4">
                        {l.revokedAt ? (
                          <span className="text-xs text-slate-400">-</span>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingStatusId === l.id}
                            onClick={() =>
                              void handleToggleWorkStatus(l.id, l.employeeName, l.workStatus)
                            }
                            title="Click to toggle between Active and Resigned"
                            className="inline-flex items-center gap-1"
                          >
                            {l.workStatus === "active" ? (
                              <Badge className="cursor-pointer border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200">
                                {updatingStatusId === l.id ? "Updating…" : "Active"}
                              </Badge>
                            ) : l.workStatus === "resigned" ? (
                              <Badge className="cursor-pointer border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200">
                                {updatingStatusId === l.id ? "Updating…" : "Resigned"}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="cursor-pointer text-slate-500">
                                Set Active
                              </Badge>
                            )}
                          </button>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{formatDate(l.issuedAt)}</td>
                      <td className="py-3 pr-4">
                        <a
                          href={`/verify/${l.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-robin-blue hover:underline"
                        >
                          Verify
                        </a>
                      </td>
                      <td className="py-3 text-right">
                        {l.revokedAt ? (
                          <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                            Revoked
                          </Badge>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={revokingId !== null}
                            onClick={() => void handleRevokeFromRow(l.id, l.employeeName)}
                            className="h-7 rounded-full px-3 text-xs"
                          >
                            {revokingId === l.id ? "Revoking…" : "Revoke"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Panel>

      <div className={canManageTeam ? "grid gap-5 xl:grid-cols-2" : ""}>
        <PrivateOverview />

        {/* TEAM MEMBERS SECTION */}
        {canManageTeam && (
          <Panel delay={440} className="p-5 sm:p-6">
            <div className="flex flex-row items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-robin-navy">Team Members</h2>
                <p className="text-sm text-slate-500">
                  Add team members by email so they can issue service letters for {me.company.name}.
                </p>
              </div>
              {!addingMember && (
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 rounded-full bg-robin-navy px-3.5 text-white hover:bg-robin-navy/90"
                  disabled={teamBusy}
                  onClick={() => {
                    setTeamError("");
                    setTeamMessage("");
                    setAddingMember(true);
                  }}
                >
                  + Add
                </Button>
              )}
            </div>

            <div className="mt-4 space-y-4">
              {teamMessage && (
                <p className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  {teamMessage}
                </p>
              )}
              {teamError && (
                <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                  {teamError}
                </p>
              )}

              {addingMember && (
                <form
                  onSubmit={handleAddTeamMember}
                  className="vf-fade flex flex-col gap-2 rounded-2xl border border-robin-blue/25 bg-robin-blue/5 p-4"
                >
                  <Input
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="Enter team member email (e.g. hr@company.com)"
                    disabled={teamBusy}
                    required
                    className="rounded-full bg-white px-4"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={teamBusy || !newMemberEmail.trim()}
                      className="rounded-full bg-robin-navy px-3.5 text-white hover:bg-robin-navy/90"
                    >
                      {teamBusy ? "Adding…" : "Add Member"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={teamBusy}
                      className="rounded-full"
                      onClick={() => {
                        setAddingMember(false);
                        setNewMemberEmail("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {teamLoading ? (
                <SkeletonList rows={2} label="Loading team members" />
              ) : members.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No team members added yet. Click <strong>+ Add</strong> to invite a member by email.
                </p>
              ) : (
                <ul className="divide-y divide-robin-navy/10">
                  {members.map((m, idx) => (
                    <li
                      key={m.id}
                      className="vf-row flex items-center justify-between gap-3 py-2.5"
                      style={{ "--i": idx } as React.CSSProperties}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-robin-blue/10 text-xs font-bold uppercase text-robin-navy">
                          {m.email.charAt(0)}
                        </span>
                        <span className="truncate text-sm font-medium text-slate-900">{m.email}</span>
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={teamBusy}
                        onClick={() => void handleRemoveTeamMember(m)}
                        className="h-7 rounded-full px-3 text-xs"
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
