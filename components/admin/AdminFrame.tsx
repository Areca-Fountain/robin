"use client";

// Branded frame for admin sub-pages (/admin/midnight, /admin/midnight/issuers).
// Same floating glass sidebar + top bar as the admin dashboard (AdminShell), so the
// Midnight pages feel like part of the same panel instead of a separate screen.

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Building2, LayoutDashboard, UserCheck, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminShell, { type AdminNavItem } from "@/components/admin/AdminShell";

type Section = "overview" | "company-submissions" | "registrar-kyc" | "manage-users";

const ITEMS: AdminNavItem<Section>[] = [
  { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
  { id: "company-submissions", label: "Company Submissions", icon: Building2 },
  { id: "registrar-kyc", label: "Registrar Verifications", icon: UserCheck },
  { id: "manage-users", label: "Manage Users & Plans", icon: Users },
];

export default function AdminFrame({
  title,
  onRefresh,
  loading = false,
  children,
}: {
  /** breadcrumb text, e.g. "Deploy Midnight contract" */
  title: string;
  onRefresh?: () => void;
  loading?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setEmail(data.session?.user?.email ?? "");
    });
    return () => {
      alive = false;
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <AdminShell
      items={ITEMS}
      active={null}
      title={title}
      // the dashboard sections live on /manage-applications
      onSelect={() => router.push("/manage-applications")}
      email={email}
      loading={loading}
      onRefresh={onRefresh ?? (() => router.refresh())}
      onSignOut={() => void signOut()}
    >
      {children}
    </AdminShell>
  );
}
