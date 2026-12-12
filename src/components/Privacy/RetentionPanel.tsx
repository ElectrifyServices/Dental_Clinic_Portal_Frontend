import { useState } from "react";
import { Button, StatusBadge, toast } from "@/components/ui";
import {
  RETENTION_RECORD_TYPES,
  apiErrorMessage,
  isForbidden,
  unwrap,
  useRetentionPoliciesQuery,
  useRunRetentionMutation,
  useSaveRetentionPolicyMutation,
} from "@/hooks/privacy/usePrivacy";

const LABEL: Record<string, string> = {
  CONSENT_FORM: "Consent forms",
  MEDICAL_RECORD: "Medical records",
  INVOICE: "Invoices",
  PATIENT_DOCUMENT: "Patient documents",
  CONSULTATION_ATTACHMENT: "X-rays & consultation files",
};

// Uploaded files may be kept for a shorter time (min 6 months); clinical records need at least 1 year.
const FILE_TYPES = ["PATIENT_DOCUMENT", "CONSULTATION_ATTACHMENT"];
const minYearsFor = (type: string) => (FILE_TYPES.includes(type) ? 0.5 : 1);

const inputCls =
  "h-9 w-28 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20";

export function RetentionPanel() {
  const q = useRetentionPoliciesQuery();
  const save = useSaveRetentionPolicyMutation();
  const run = useRunRetentionMutation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const policies: any[] = unwrap<any[]>(q.data) || [];
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [report, setReport] = useState<any | null>(null);

  if (q.isError) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-6 text-sm text-muted-foreground">
        {isForbidden(q.error)
          ? "Only clinic administrators can manage data retention."
          : apiErrorMessage(q.error, "Could not load retention policies.")}
      </div>
    );
  }

  const policyFor = (type: string) => policies.find((p) => p.record_type === type);

  const saveOne = async (type: string) => {
    const years = Number(drafts[type] ?? (policyFor(type) ? policyFor(type).retention_days / 365 : ""));
    if (!years || years < minYearsFor(type)) {
      toast.error(minYearsFor(type) < 1 ? "Enter at least 0.5 year (6 months)" : "Enter at least 1 year");
      return;
    }
    try {
      await save.mutateAsync({
        record_type: type,
        retention_days: Math.round(years * 365),
        is_active: policyFor(type)?.is_active ?? true,
      });
      toast.success(`${LABEL[type]} policy saved`);
      setDrafts((d) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [type]: _omit, ...rest } = d;
        return rest;
      });
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not save policy"));
    }
  };

  const toggle = async (type: string) => {
    const p = policyFor(type);
    if (!p) return;
    try {
      await save.mutateAsync({ record_type: type, retention_days: p.retention_days, is_active: !p.is_active });
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not update policy"));
    }
  };

  const preview = async () => {
    try {
      const res = await run.mutateAsync({ dry_run: true });
      setReport(unwrap(res));
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not run preview"));
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Set how long each kind of record is kept. Use <strong>Preview</strong> to see how many records are older than the
        policy. Records are never deleted from this screen; deletion only runs if the server administrator has switched it
        on.
      </p>

      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-2.5">Record type</th>
              <th className="text-left px-4 py-2.5">Keep for (years)</th>
              <th className="text-left px-4 py-2.5">Policy</th>
              <th className="text-right px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {RETENTION_RECORD_TYPES.map((type) => {
              const p = policyFor(type);
              const shown = drafts[type] ?? (p ? String(Math.round((p.retention_days / 365) * 10) / 10) : "");
              return (
                <tr key={type} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{LABEL[type]}</td>
                  <td className="px-4 py-3">
                    <input
                      className={inputCls}
                      type="number"
                      min={minYearsFor(type)}
                      step={0.5}
                      placeholder="Not set"
                      value={shown}
                      onChange={(e) => setDrafts({ ...drafts, [type]: e.target.value })}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {!p ? (
                      <StatusBadge variant="gray">No policy</StatusBadge>
                    ) : p.is_active ? (
                      <button type="button" onClick={() => toggle(type)}><StatusBadge variant="green">Active</StatusBadge></button>
                    ) : (
                      <button type="button" onClick={() => toggle(type)}><StatusBadge variant="amber">Paused</StatusBadge></button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" onClick={() => saveOne(type)} disabled={save.isPending || drafts[type] === undefined}>
                      Save
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={preview} disabled={run.isPending}>
          Preview what would be removed
        </Button>
        {report && <span className="text-xs text-muted-foreground">Dry run only — nothing was deleted.</span>}
      </div>

      {report && (
        <div className="rounded-xl border border-border p-4 text-sm space-y-1">
          {(report.results ?? []).length === 0 && <p className="text-muted-foreground">No active policies yet.</p>}
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {(report.results ?? []).map((r: any) => (
            <p key={r.record_type}>
              <strong>{LABEL[r.record_type] ?? r.record_type}</strong>: {r.expired} record{r.expired === 1 ? "" : "s"} older
              than {Math.round((r.retention_days / 365) * 10) / 10} year(s)
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
