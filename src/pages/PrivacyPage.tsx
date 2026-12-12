import { useState } from "react";
import { PageHeader, FilterTabs } from "@/components/ui";
import { RightsRequestsPanel } from "@/components/Privacy/RightsRequestsPanel";
import { RetentionPanel } from "@/components/Privacy/RetentionPanel";

/** Privacy & data protection: patient rights requests (B5) and data retention (B6). */
export function PrivacyPage() {
  const [tab, setTab] = useState("requests");
  return (
    <div className="space-y-4">
      <PageHeader title="Privacy" subtitle="Patient privacy requests and data retention" />
      <FilterTabs
        tabs={[
          { key: "requests", label: "Patient requests" },
          { key: "retention", label: "Data retention" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === "requests" ? <RightsRequestsPanel /> : <RetentionPanel />}
    </div>
  );
}
