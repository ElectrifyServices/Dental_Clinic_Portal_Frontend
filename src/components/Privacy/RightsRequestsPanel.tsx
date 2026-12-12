import { useState } from "react";
import { Button, Modal, StatusBadge, FilterTabs, toast } from "@/components/ui";
import {
  REQUEST_TYPES,
  apiErrorMessage,
  isForbidden,
  unwrap,
  useRightsRequestsQuery,
  useUpdateRightsRequestMutation,
} from "@/hooks/privacy/usePrivacy";

const STATUS_VARIANT: Record<string, "blue" | "amber" | "green" | "red"> = {
  OPEN: "blue",
  IN_PROGRESS: "amber",
  COMPLETED: "green",
  REJECTED: "red",
};

const fmtDate = (v?: string) =>
  v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const inputCls =
  "h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20";

export function RightsRequestsPanel() {
  const [statusTab, setStatusTab] = useState("ALL");
  const [type, setType] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selected, setSelected] = useState<any | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: Record<string, any> = { limit: 50 };
  if (statusTab === "OVERDUE") params.overdue = "true";
  else if (statusTab !== "ALL") params.status = statusTab;
  if (type) params.type = type;

  const q = useRightsRequestsQuery(params);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = unwrap<any[]>(q.data) || [];
  const now = Date.now();

  if (q.isError) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-6 text-sm text-muted-foreground">
        {isForbidden(q.error)
          ? "You do not have permission to view privacy requests."
          : apiErrorMessage(q.error, "Could not load privacy requests.")}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Requests from patients to see, correct or erase their data, or to raise a privacy complaint. Each request must be
        answered within 30 days. Log a new request from the patient's <strong>Privacy &amp; Consent</strong> tab.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          tabs={[
            { key: "ALL", label: "All" },
            { key: "OPEN", label: "Open" },
            { key: "IN_PROGRESS", label: "In progress" },
            { key: "COMPLETED", label: "Completed" },
            { key: "REJECTED", label: "Rejected" },
            { key: "OVERDUE", label: "Overdue" },
          ]}
          active={statusTab}
          onChange={setStatusTab}
        />
        <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {REQUEST_TYPES.map((t) => (
            <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-2.5">Type</th>
              <th className="text-left px-4 py-2.5">Patient</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5">Received</th>
              <th className="text-left px-4 py-2.5">Due</th>
              <th className="text-right px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>
            )}
            {!q.isLoading && items.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">No requests found.</td></tr>
            )}
            {items.map((r) => {
              const open = r.status === "OPEN" || r.status === "IN_PROGRESS";
              const overdue = open && new Date(r.due_at).getTime() < now;
              return (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{r.type.charAt(0) + r.type.slice(1).toLowerCase()}</td>
                  <td className="px-4 py-3 text-foreground font-medium">{r.patient_name || `${String(r.patient_id).slice(0, 8)}…`}</td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={STATUS_VARIANT[r.status] ?? "gray"}>{r.status.replace("_", " ")}</StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                  <td className={"px-4 py-3 " + (overdue ? "text-red-600 font-semibold" : "text-muted-foreground")}>
                    {fmtDate(r.due_at)}{overdue ? " · overdue" : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                      {open ? "Update" : "View"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && <RequestDetailModal request={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function RequestDetailModal({ request, onClose }: { request: any; onClose: () => void }) {
  const update = useUpdateRightsRequestMutation();
  const closed = request.status === "COMPLETED" || request.status === "REJECTED";
  const [status, setStatus] = useState<string>(closed ? request.status : "IN_PROGRESS");
  const [note, setNote] = useState<string>(request.resolution_note || "");

  const submit = async () => {
    try {
      await update.mutateAsync({ id: request.id, status, resolution_note: note.trim() || undefined });
      toast.success("Request updated");
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not update request"));
    }
  };

  return (
    <Modal
      title={`${request.type.charAt(0) + request.type.slice(1).toLowerCase()} request`}
      subtitle={`Received ${fmtDate(request.created_at)} · due ${fmtDate(request.due_at)}`}
      onClose={onClose}
      size="md"
      footer={
        closed ? (
          <div className="flex justify-end"><Button variant="outline" onClick={onClose}>Close</Button></div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={submit} disabled={update.isPending || (status === "REJECTED" && !note.trim())}>Save</Button>
          </div>
        )
      }
    >
      <div className="space-y-4 text-sm">
        <div>
          <p className="text-xs uppercase text-muted-foreground mb-1">Patient's request</p>
          <p className="whitespace-pre-wrap">{request.details || "No details provided."}</p>
        </div>
        {request.type === "ERASURE" && !closed && (
          <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            Marking an erasure request as completed only records the decision. It does not delete anything automatically.
          </p>
        )}
        <label className="block font-medium">
          Status
          <select
            className={inputCls + " w-full mt-1"}
            value={status}
            disabled={closed}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="IN_PROGRESS">In progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected (note required)</option>
            {closed && <option value={request.status}>{request.status}</option>}
          </select>
        </label>
        <label className="block font-medium">
          Resolution note
          <textarea
            className={inputCls + " w-full mt-1 h-24 py-2"}
            value={note}
            disabled={closed}
            onChange={(e) => setNote(e.target.value)}
            maxLength={2000}
          />
        </label>
      </div>
    </Modal>
  );
}
