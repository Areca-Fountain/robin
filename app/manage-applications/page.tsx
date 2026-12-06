"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { authedPost } from "@/lib/client-auth";
import { Building2, LayoutDashboard, UserCheck, Users } from "lucide-react";
import AdminShell, { type AdminNavItem } from "@/components/admin/AdminShell";
import AdminOverview from "@/components/admin/AdminOverview";
import { Notice } from "@/components/dashboard/ai-ui";
import ManageUsers from "@/components/admin/ManageUsers";
import RegistrarVerifications, { RegistrarReviewModal } from "@/components/admin/RegistrarVerifications";
import CompanySubmissions, { StatusBadge } from "@/components/admin/CompanySubmissions";
import { CompanyEditModal, CompanyPreviewModal, type DocTab } from "@/components/admin/CompanyModals";
import type { PlatformStats } from "@/lib/admin-analytics";

interface CompanyApplication {
  id: string;
  user_id?: string | null;
  registrar_user_id?: string | null;
  rep_name: string;
  rep_email: string;
  rep_role: string;
  rep_letter_url: string;
  company_name: string;
  company_email?: string | null;
  br_number: string;
  office_address?: string | null;
  contact_number?: string | null;
  br_document_url: string;
  kyc_document_url: string;
  wallet_address: string;
  signed_message: string;
  wallet_signature: string;
  status: "Pending" | "Under Review" | "Verified" | "Rejected" | string;
  subscription_plan?: "Free" | "Premium" | string;
  subscription_status?: string;
  created_at: string;
}

interface RegistrarProfile {
  user_id: string;
  registrar_type: "Individual" | "Business" | string;
  full_name: string;
  private_address: string;
  contact_number: string;
  nic_or_br_number: string;
  verification_doc_url: string;
  verification_status: "Unverified" | "Pending" | "Verified" | "Rejected" | string;
  subscription_plan: "Free" | "Premium" | string;
  subscription_status: string;
  updated_at?: string;
}

type AdminSection =
  | "overview"
  | "company-submissions"
  | "registrar-kyc"
  | "manage-users";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [platform, setPlatform] = useState<PlatformStats | null>(null);

  const [applications, setApplications] = useState<CompanyApplication[]>([]);
  const [registrars, setRegistrars] = useState<RegistrarProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Pending" | "Under Review" | "Verified" | "Rejected"
  >("ALL");

  // Company Preview & Edit Modal States
  const [selectedApp, setSelectedApp] = useState<CompanyApplication | null>(null);
  const [activeDocTab, setActiveDocTab] = useState<DocTab>("br");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingAppId, setDeletingAppId] = useState<string | null>(null);

  const [editingApp, setEditingApp] = useState<CompanyApplication | null>(null);
  const [editCompanyName, setEditCompanyName] = useState("");
  const [editBrNumber, setEditBrNumber] = useState("");
  const [editOfficeAddress, setEditOfficeAddress] = useState("");
  const [editContactNumber, setEditContactNumber] = useState("");
  const [editRepName, setEditRepName] = useState("");
  const [editRepRole, setEditRepRole] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Registrar KYC Preview & Delete Modal States
  const [selectedRegistrar, setSelectedRegistrar] = useState<RegistrarProfile | null>(null);
  const [updatingRegistrarId, setUpdatingRegistrarId] = useState<string | null>(null);
  const [deletingRegId, setDeletingRegId] = useState<string | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [adminEmail, setAdminEmail] = useState("");

  // Helper for authenticated DELETE requests
  const authedDelete = async (url: string, body: Record<string, unknown>) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return fetch(url, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  };

  // Loads everything through the admin-only API (the server checks ADMIN_EMAILS)
  const loadAdminData = useCallback(async () => {
    const res = await authedPost("/api/admin/overview");
    if (res.status === 401 || res.status === 403) {
      router.replace("/login");
      throw new Error("Admin session unauthorized. Redirecting to login...");
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Failed to load admin data");
    return json as {
      adminEmail: string;
      applications: CompanyApplication[];
      registrars: RegistrarProfile[];
      platform: PlatformStats;
    };
  }, [router]);

  // Manual refresh handler
  const fetchAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadAdminData();
      setAdminEmail(data.adminEmail);
      setApplications(data.applications);
      setRegistrars(data.registrars);
      setPlatform(data.platform);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load admin data";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, [loadAdminData]);

  // Sign out and return to the portal home
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  // Initial fetch on mount
  useEffect(() => {
    let isMounted = true;

    loadAdminData()
      .then((data) => {
        if (!isMounted) return;
        setAdminEmail(data.adminEmail);
        setApplications(data.applications);
        setRegistrars(data.registrars);
        setPlatform(data.platform);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : "Failed to load admin data";
        setFeedbackMsg({ type: "error", text: msg });
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [loadAdminData]);

  // Transition Pending company submission to "Under Review" when Admin previews/downloads
  const markAsUnderReviewIfPending = async (
    app: CompanyApplication
  ): Promise<CompanyApplication> => {
    if (app.status !== "Pending") return app;

    try {
      const res = await authedPost("/api/admin/applications", {
        id: app.id,
        status: "Under Review",
        onlyIfPending: true,
      });
      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        const updatedApp: CompanyApplication = {
          ...app,
          status: json.updated === false ? (json.status ?? app.status) : "Under Review",
        };
        setApplications((prev) =>
          prev.map((item) => (item.id === app.id ? updatedApp : item))
        );
        return updatedApp;
      } else {
        setFeedbackMsg({
          type: "error",
          text: `Could not update status to Under Review: ${json.error ?? "Unknown error"}`,
        });
      }
    } catch (err) {
      console.error("Failed to transition to Under Review:", err);
    }
    return app;
  };

  // Preview Company Application
  const handlePreviewClick = async (app: CompanyApplication) => {
    setActiveDocTab("br");
    setSelectedApp(app);
    const updatedApp = await markAsUnderReviewIfPending(app);
    setSelectedApp(updatedApp);
  };

  // Open Edit Modal for Pending / Under Review Company Submission
  const openEditModal = (app: CompanyApplication) => {
    if (app.status === "Verified" || app.status === "Rejected") {
      setFeedbackMsg({
        type: "error",
        text: "Only Pending or Under Review submissions can be edited.",
      });
      return;
    }
    setEditingApp(app);
    setEditCompanyName(app.company_name);
    setEditBrNumber(app.br_number);
    setEditOfficeAddress(app.office_address || "");
    setEditContactNumber(app.contact_number || "");
    setEditRepName(app.rep_name);
    setEditRepRole(app.rep_role);
  };

  // Save Admin Metadata Edits
  const handleSaveEditDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setSavingEdit(true);
    setFeedbackMsg(null);

    try {
      const res = await authedPost("/api/admin/applications", {
        id: editingApp.id,
        editDetails: {
          company_name: editCompanyName,
          br_number: editBrNumber,
          office_address: editOfficeAddress,
          contact_number: editContactNumber,
          rep_name: editRepName,
          rep_role: editRepRole,
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to update submission details");

      setApplications((prev) =>
        prev.map((item) =>
          item.id === editingApp.id
            ? {
                ...item,
                company_name: editCompanyName.trim(),
                br_number: editBrNumber.trim(),
                office_address: editOfficeAddress.trim(),
                contact_number: editContactNumber.trim(),
                rep_name: editRepName.trim(),
                rep_role: editRepRole.trim(),
              }
            : item
        )
      );
      setEditingApp(null);
      setFeedbackMsg({
        type: "success",
        text: `Updated submission details for "${editCompanyName.trim()}".`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save edits";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Spam / Rejected Company Application (Verified companies are protected)
  const handleDeleteApplication = async (app: CompanyApplication) => {
    if (app.status === "Verified") {
      setFeedbackMsg({
        type: "error",
        text: "Verified companies cannot be deleted to preserve service letter audit integrity.",
      });
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete the ${app.status} application for "${app.company_name}" (${app.br_number})? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingAppId(app.id);
    setFeedbackMsg(null);
    try {
      const res = await authedDelete("/api/admin/applications", { id: app.id });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to delete application");

      setApplications((prev) => prev.filter((item) => item.id !== app.id));
      if (selectedApp?.id === app.id) setSelectedApp(null);
      setFeedbackMsg({
        type: "success",
        text: `Deleted submission "${app.company_name}".`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete application";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setDeletingAppId(null);
    }
  };

  // Delete Unverified / Rejected Registrar Profile (Verified registrars are protected)
  const handleDeleteRegistrar = async (reg: RegistrarProfile) => {
    if (reg.verification_status === "Verified") {
      setFeedbackMsg({
        type: "error",
        text: "Verified registrar accounts cannot be deleted.",
      });
      return;
    }

    const confirmed = window.confirm(
      `Delete registrar profile "${reg.full_name || reg.user_id}"? Any companies submitted by this registrar will remain safely in the system.`
    );
    if (!confirmed) return;

    setDeletingRegId(reg.user_id);
    setFeedbackMsg(null);
    try {
      const res = await authedDelete("/api/admin/registrars", { userId: reg.user_id });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to delete registrar profile");

      setRegistrars((prev) => prev.filter((r) => r.user_id !== reg.user_id));
      if (selectedRegistrar?.user_id === reg.user_id) setSelectedRegistrar(null);
      setFeedbackMsg({
        type: "success",
        text: `Removed registrar profile "${reg.full_name || reg.user_id}".`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete registrar profile";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setDeletingRegId(null);
    }
  };

  // Download Document
  const handleDownloadDocument = async (
    url: string,
    filename: string,
    app?: CompanyApplication
  ) => {
    if (app) {
      const updatedApp = await markAsUnderReviewIfPending(app);
      if (selectedApp?.id === app.id) {
        setSelectedApp(updatedApp);
      }
    }

    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  // Approve or Reject Company Application (Once Rejected, cannot be Re-Approved)
  const handleCompanyStatusUpdate = async (
    app: CompanyApplication,
    newStatus: "Verified" | "Rejected"
  ) => {
    if (app.status === "Rejected" && newStatus === "Verified") {
      setFeedbackMsg({
        type: "error",
        text: "Rejected applications cannot be approved again.",
      });
      return;
    }

    setUpdatingId(app.id);
    setFeedbackMsg(null);
    try {
      const res = await authedPost("/api/admin/applications", { id: app.id, status: newStatus });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to update company status");

      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status: newStatus } : item))
      );

      if (selectedApp?.id === app.id) {
        setSelectedApp({ ...selectedApp, status: newStatus });
      }

      setFeedbackMsg({
        type: "success",
        text: `Company "${app.company_name}" status updated to ${newStatus}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update company status";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setUpdatingId(null);
    }
  };

  // Toggle Company Subscription Plan
  const handleCompanyPlanOverride = async (
    app: CompanyApplication,
    plan: "Free" | "Premium"
  ) => {
    setUpdatingId(app.id);
    setFeedbackMsg(null);
    try {
      const res = await authedPost("/api/admin/applications", {
        id: app.id,
        subscriptionPlan: plan,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to update company plan");

      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? { ...item, subscription_plan: plan, subscription_status: "Active" }
            : item
        )
      );

      setFeedbackMsg({
        type: "success",
        text: `Updated "${app.company_name}"'s plan to ${plan}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update company plan";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setUpdatingId(null);
    }
  };

  // Approve or Reject Registrar Profile KYC
  const handleRegistrarKycUpdate = async (
    reg: RegistrarProfile,
    newStatus: "Verified" | "Rejected"
  ) => {
    if (reg.verification_status === "Rejected" && newStatus === "Verified") {
      setFeedbackMsg({
        type: "error",
        text: "Rejected registrar verification cannot be approved again.",
      });
      return;
    }

    setUpdatingRegistrarId(reg.user_id);
    setFeedbackMsg(null);
    try {
      const res = await authedPost("/api/admin/registrars", {
        userId: reg.user_id,
        verificationStatus: newStatus,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to update registrar KYC");

      setRegistrars((prev) =>
        prev.map((r) =>
          r.user_id === reg.user_id ? { ...r, verification_status: newStatus } : r
        )
      );

      if (selectedRegistrar?.user_id === reg.user_id) {
        setSelectedRegistrar({ ...selectedRegistrar, verification_status: newStatus });
      }

      setFeedbackMsg({
        type: "success",
        text: `Registrar "${reg.full_name || reg.user_id}" KYC marked as ${newStatus}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update registrar KYC";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setUpdatingRegistrarId(null);
    }
  };

  // Toggle Registrar Subscription Plan
  const handleAdminPlanOverride = async (
    reg: RegistrarProfile,
    plan: "Free" | "Premium"
  ) => {
    setUpdatingRegistrarId(reg.user_id);
    setFeedbackMsg(null);
    try {
      const res = await authedPost("/api/admin/registrars", {
        userId: reg.user_id,
        subscriptionPlan: plan,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Failed to update plan");

      setRegistrars((prev) =>
        prev.map((r) =>
          r.user_id === reg.user_id
            ? { ...r, subscription_plan: plan, subscription_status: "Active" }
            : r
        )
      );
      setFeedbackMsg({
        type: "success",
        text: `Updated ${reg.full_name || "Registrar"}'s plan to ${plan}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update plan";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setUpdatingRegistrarId(null);
    }
  };

  // Filtered Company Submissions
  const filteredApps = applications.filter((app) => {
    const matchesStatus = statusFilter === "ALL" || app.status === statusFilter;
    const matchesQuery =
      app.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.br_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.rep_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.company_email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.contact_number || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  // Metrics
  const metrics = {
    totalCompanies: applications.length,
    pendingReview: applications.filter(
      (a) => a.status === "Pending" || a.status === "Under Review"
    ).length,
    verifiedCompanies: applications.filter((a) => a.status === "Verified").length,
    rejectedCompanies: applications.filter((a) => a.status === "Rejected").length,
    totalRegistrars: registrars.length,
    pendingRegistrarKyc: registrars.filter((r) => r.verification_status === "Pending").length,
  };

  const getStatusBadge = (status: string) => <StatusBadge status={status} />;

  const navItems: AdminNavItem<AdminSection>[] = [
    { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
    { id: "company-submissions", label: "Company Submissions", icon: Building2, badge: metrics.pendingReview },
    { id: "registrar-kyc", label: "Registrar Verifications", icon: UserCheck, badge: metrics.pendingRegistrarKyc },
    { id: "manage-users", label: "Manage Users & Plans", icon: Users },
  ];

  const selectSection = (id: AdminSection) => {
    setFeedbackMsg(null);
    setActiveSection(id);
  };

  const withApp = (id: string, run: (app: CompanyApplication) => void) => {
    const app = applications.find((a) => a.id === id);
    if (app) run(app);
  };

  const overlays = (
    <>
      {/* COMPANY EDIT + PREVIEW DIALOGS (components/admin/CompanyModals.tsx) */}
      {editingApp && (
        <CompanyEditModal
          values={{
            company_name: editCompanyName,
            br_number: editBrNumber,
            contact_number: editContactNumber,
            office_address: editOfficeAddress,
            rep_name: editRepName,
            rep_role: editRepRole,
          }}
          onChange={(key, value) => {
            if (key === "company_name") setEditCompanyName(value);
            else if (key === "br_number") setEditBrNumber(value);
            else if (key === "contact_number") setEditContactNumber(value);
            else if (key === "office_address") setEditOfficeAddress(value);
            else if (key === "rep_name") setEditRepName(value);
            else setEditRepRole(value);
          }}
          saving={savingEdit}
          onSubmit={handleSaveEditDetails}
          onClose={() => setEditingApp(null)}
        />
      )}

      {selectedApp && (
        <CompanyPreviewModal
          app={selectedApp}
          tab={activeDocTab}
          onTab={setActiveDocTab}
          busy={updatingId === selectedApp.id}
          onClose={() => setSelectedApp(null)}
          onDownload={(url, fileName) => void handleDownloadDocument(url, fileName, selectedApp)}
          onApprove={() => void handleCompanyStatusUpdate(selectedApp, "Verified")}
          onReject={() => void handleCompanyStatusUpdate(selectedApp, "Rejected")}
        />
      )}

      {/* REGISTRAR KYC REVIEW DIALOG (components/admin/RegistrarVerifications.tsx) */}
      {selectedRegistrar && (
        <RegistrarReviewModal
          reg={selectedRegistrar}
          busy={updatingRegistrarId === selectedRegistrar.user_id}
          onClose={() => setSelectedRegistrar(null)}
          onVerify={() => void handleRegistrarKycUpdate(selectedRegistrar, "Verified")}
          onReject={() => void handleRegistrarKycUpdate(selectedRegistrar, "Rejected")}
        />
      )}
    </>
  );

  return (
    <AdminShell
      items={navItems}
      active={activeSection}
      onSelect={selectSection}
      email={adminEmail}
      loading={loading}
      onRefresh={() => void fetchAllAdminData()}
      onSignOut={() => void handleSignOut()}
      overlays={overlays}
    >
        {activeSection !== "overview" && (
          <h1 className="anim-rise text-3xl font-bold tracking-tight text-robin-navy">
            {navItems.find((n) => n.id === activeSection)?.label}
          </h1>
        )}

        {feedbackMsg && (
          <Notice tone={feedbackMsg.type === "success" ? "ok" : "error"}>{feedbackMsg.text}</Notice>
        )}

        {/* 1. OVERVIEW & ANALYTICS */}
        {activeSection === "overview" && (
          <AdminOverview
            applications={applications}
            registrars={registrars}
            platform={platform}
            loading={loading}
            busyId={updatingId}
            onInspect={(id) => withApp(id, (app) => void handlePreviewClick(app))}
            onApprove={(id) => withApp(id, (app) => void handleCompanyStatusUpdate(app, "Verified"))}
            onOpenQueue={() => selectSection("company-submissions")}
            onOpenRegistrars={() => selectSection("registrar-kyc")}
          />
        )}

        {/* 2. COMPANY SUBMISSIONS */}
        {activeSection === "company-submissions" && (
          <CompanySubmissions
            apps={filteredApps}
            allApps={applications}
            loading={loading}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            statusFilter={statusFilter}
            onFilter={setStatusFilter}
            updatingId={updatingId}
            deletingId={deletingAppId}
            onPreview={(a) => withApp(a.id, (app) => void handlePreviewClick(app))}
            onEdit={(a) => withApp(a.id, openEditModal)}
            onApprove={(a) => withApp(a.id, (app) => void handleCompanyStatusUpdate(app, "Verified"))}
            onReject={(a) => withApp(a.id, (app) => void handleCompanyStatusUpdate(app, "Rejected"))}
            onDelete={(a) => withApp(a.id, (app) => void handleDeleteApplication(app))}
          />
        )}

        {/* 3. REGISTRAR VERIFICATIONS */}
        {activeSection === "registrar-kyc" && (
          <RegistrarVerifications
            registrars={registrars}
            loading={loading}
            updatingId={updatingRegistrarId}
            deletingId={deletingRegId}
            onPreview={(r) => setSelectedRegistrar(registrars.find((x) => x.user_id === r.user_id) ?? null)}
            onVerify={(r) => { const reg = registrars.find((x) => x.user_id === r.user_id); if (reg) void handleRegistrarKycUpdate(reg, "Verified"); }}
            onReject={(r) => { const reg = registrars.find((x) => x.user_id === r.user_id); if (reg) void handleRegistrarKycUpdate(reg, "Rejected"); }}
            onDelete={(r) => { const reg = registrars.find((x) => x.user_id === r.user_id); if (reg) void handleDeleteRegistrar(reg); }}
          />
        )}

        {/* 4. MANAGE USERS & SUBSCRIPTIONS */}
        {activeSection === "manage-users" && (
          <ManageUsers
            registrars={registrars}
            companies={applications}
            updatingRegistrarId={updatingRegistrarId}
            updatingCompanyId={updatingId}
            onRegistrarPlan={(r, plan) => { const reg = registrars.find((x) => x.user_id === r.user_id); if (reg) void handleAdminPlanOverride(reg, plan); }}
            onCompanyPlan={(c, plan) => withApp(c.id, (app) => void handleCompanyPlanOverride(app, plan))}
          />
        )}
    </AdminShell>
  );
}
