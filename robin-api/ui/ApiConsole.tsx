"use client";

import { useState } from "react";
import { Activity, BookOpen, KeyRound, Terminal } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { PageHero, TabSwitch } from "@/components/dashboard/ai-ui";
import ApiKeysPanel from "@/robin-api/ui/ApiKeysPanel";
import UsagePanel from "@/robin-api/ui/UsagePanel";
import QuickStartPanel from "@/robin-api/ui/QuickStartPanel";
import PlaygroundPanel from "@/robin-api/ui/PlaygroundPanel";

const TABS = [
  { id: "keys", label: "API Keys", icon: KeyRound },
  { id: "start", label: "Quick start", icon: BookOpen },
  { id: "playground", label: "Playground", icon: Terminal },
  { id: "usage", label: "Usage", icon: Activity },
] as const;

type TabId = (typeof TABS)[number]["id"];

const SUBTITLES: Record<TabId, string> = {
  keys: "Let your own software (HR system, website, scripts) work with Robin without logging in.",
  start: "Connect your own software to Robin in four steps.",
  playground: "Try the API from your browser with one of your keys.",
  usage: "What your software has been doing with the Robin API.",
};

/** The whole "API" page of the company dashboard */
export default function ApiConsole() {
  const { me } = useCompany();
  const [tab, setTab] = useState<TabId>("keys");

  if (!me) return null;
  // Team accounts only see the "not allowed" message from the keys panel
  if (me.role === "team") {
    return (
      <div className="space-y-6">
        <PageHero icon={KeyRound} title="API Keys" subtitle={SUBTITLES.keys} />
        <ApiKeysPanel />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={KeyRound}
        title="API Keys"
        subtitle={SUBTITLES[tab]}
        actions={<TabSwitch tabs={[...TABS]} value={tab} onChange={setTab} label="API sections" />}
      />

      {/* key= restarts the entrance animation each time the tab changes */}
      <div key={tab} className="vf-fade">
        {tab === "keys" && <ApiKeysPanel />}
        {tab === "start" && <QuickStartPanel />}
        {tab === "playground" && <PlaygroundPanel />}
        {tab === "usage" && <UsagePanel />}
      </div>
    </div>
  );
}
