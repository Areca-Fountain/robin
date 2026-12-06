"use client";

// Admin: deploy the robin_private contract to Midnight, one time.
// The UI lives in components/admin/DeployMidnightPanel.tsx; this page only adds the
// admin-only gate and the branded admin frame.

import RoleGate from "@/components/auth/RoleGate";
import AdminFrame from "@/components/admin/AdminFrame";
import DeployMidnightPanel from "@/components/admin/DeployMidnightPanel";

export default function DeployMidnightPage() {
  return (
    <RoleGate role="admin">
      <AdminFrame title="Deploy Midnight contract">
        <DeployMidnightPanel />
      </AdminFrame>
    </RoleGate>
  );
}
