"use client";

import type { ReactNode } from "react";
import RoleGate from "@/components/auth/RoleGate";
import CompanyProvider from "@/components/dashboard/CompanyProvider";
import DashboardShell from "@/components/dashboard/DashboardShell";

// The company dashboard has its own shell (sidebar + top bar). The site Navbar hides itself
// on /dashboard routes, see components/layout/Navbar.tsx.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGate role="company">
      <CompanyProvider>
        <DashboardShell>{children}</DashboardShell>
      </CompanyProvider>
    </RoleGate>
  );
}
