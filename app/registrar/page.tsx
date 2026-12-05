"use client";

// Registrar portal. This file owns the data (session, profile, submissions) and the page-level
// effects (PayHere return, sign-out). The screens live in components/registrar/sections/*,
// inside the same floating-sidebar shell the company dashboard uses.

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import RegistrarSignIn from "@/components/auth/RegistrarSignIn";
import { uploadDocument, type UploadPurpose } from "@/lib/documents-client";
import RegistrarShell, { RegistrarBackdrop } from "@/components/registrar/RegistrarShell";
import { Toast } from "@/components/registrar/registrar-ui";
import ManageSubmissions from "@/components/registrar/sections/ManageSubmissions";
import AddSubmission from "@/components/registrar/sections/AddSubmission";
import ProfileSettings from "@/components/registrar/sections/ProfileSettings";
import ProfileVerification from "@/components/registrar/sections/ProfileVerification";
import ManageSubscription from "@/components/registrar/sections/ManageSubscription";
import type {
  CompanyApplication,
  Feedback,
  RegistrarCtx,
  RegistrarProfile,
  SidebarSection,
} from "@/components/registrar/types";

export default function RegistrarDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<SidebarSection>("manage-submissions");
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [applications, setApplications] = useState<CompanyApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);

  const [profile, setProfile] = useState<RegistrarProfile>({
    user_id: "",
    username: "",
    registrar_type: "Individual",
    full_name: "",
    private_address: "",
    contact_number: "",
    nic_or_br_number: "",
    verification_doc_url: "",
    verification_status: "Unverified",
    subscription_plan: "Free",
    subscription_status: "Active",
  });

  const uploadDocumentFile = async (file: File, folder: string): Promise<string> =>
    uploadDocument(file, folder as UploadPurpose);

  const loadRegistrarApplications = useCallback(async (currentUser: User) => {
    setAppsLoading(true);
    try {
      const { data, error } = await supabase
        .from("company_applications")
        .select("*")
        .or(`user_id.eq.${currentUser.id},registrar_user_id.eq.${currentUser.id}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setApplications((data as CompanyApplication[]) || []);
    } catch (err: unknown) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to load submissions" });
    } finally {
      setAppsLoading(false);
    }
  }, []);

  const loadRegistrarProfile = useCallback(async (currentUser: User) => {
    const fallback: RegistrarProfile = {
      user_id: currentUser.id,
      email: currentUser.email || "",
      username: (currentUser.user_metadata?.username as string) || "",
      registrar_type: "Individual",
      full_name: currentUser.user_metadata?.full_name || "",
      private_address: "",
      contact_number: "",
      nic_or_br_number: "",
      verification_doc_url: "",
      verification_status: "Unverified",
      subscription_plan: "Free",
      subscription_status: "Active",
    };

    try {
      const { data, error } = await supabase
        .from("registrar_profiles")
        .select("*")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (!error && data) {
        setProfile({ ...fallback, ...(data as Partial<RegistrarProfile>) });
      } else {
        setProfile(fallback);
      }
    } catch {
      setProfile(fallback);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!isMounted) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        await loadRegistrarApplications(currentUser);
        await loadRegistrarProfile(currentUser);

        // PayHere sends the registrar back here with ?payment=...
        const params = new URLSearchParams(window.location.search);
        const paymentStatus = params.get("payment");
        const orderId = params.get("order_id");

        if (paymentStatus === "success" && orderId && session?.access_token) {
          setActiveSection("manage-subscription");
          const res = await fetch("/api/payhere/confirm-client", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ orderId, accountType: "registrar" }),
          });
          if (res.ok) {
            setFeedback({
              type: "success",
              text: "PayHere payment confirmed! Upgraded to Premium Plan ($10/month) — Unlimited company submissions unlocked!",
            });
            await loadRegistrarProfile(currentUser);
          }
          window.history.replaceState({}, "", "/registrar");
        } else if (paymentStatus === "cancelled") {
          setActiveSection("manage-subscription");
          setFeedback({
            type: "error",
            text: "PayHere payment was cancelled. Your account remains on the Free Plan.",
          });
          window.history.replaceState({}, "", "/registrar");
        }
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        loadRegistrarApplications(currentUser);
        loadRegistrarProfile(currentUser);
      } else {
        setApplications([]);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadRegistrarApplications, loadRegistrarProfile]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setApplications([]);
    setFeedback(null);
    setActiveSection("manage-submissions");
  };

  const go = (section: SidebarSection) => {
    setFeedback(null);
    setActiveSection(section);
  };

  if (authLoading) {
    return (
      <RegistrarBackdrop>
        <div className="relative m-auto flex flex-col items-center gap-4" role="status">
          <Image src="/robin-bird.png" alt="" width={345} height={343} className="vp-breathe size-16" priority />
          <p className="text-sm font-medium text-robin-navy">Loading Robin Registrar Portal…</p>
        </div>
      </RegistrarBackdrop>
    );
  }

  if (!user) return <RegistrarSignIn />;

  const ctx: RegistrarCtx = {
    user,
    profile,
    setProfile,
    applications,
    setApplications,
    appsLoading,
    reloadApplications: () => loadRegistrarApplications(user),
    reloadProfile: () => loadRegistrarProfile(user),
    notify: setFeedback,
    go,
    uploadDocumentFile,
  };

  return (
    <>
      <RegistrarShell
        user={user}
        profile={profile}
        applications={applications}
        active={activeSection}
        onSelect={go}
        signOut={handleSignOut}
        wide={activeSection === "manage-submissions"}
      >
        {activeSection === "manage-submissions" && <ManageSubmissions ctx={ctx} />}
        {activeSection === "add-submission" && <AddSubmission ctx={ctx} />}
        {activeSection === "profile-settings" && (
          <ProfileSettings
            ctx={ctx}
            signOutLocal={() => {
              setUser(null);
              setFeedback(null);
            }}
          />
        )}
        {activeSection === "profile-verification" && <ProfileVerification ctx={ctx} />}
        {activeSection === "manage-subscription" && <ManageSubscription ctx={ctx} />}
      </RegistrarShell>

      {feedback && <Toast feedback={feedback} onClose={() => setFeedback(null)} />}
    </>
  );
}
