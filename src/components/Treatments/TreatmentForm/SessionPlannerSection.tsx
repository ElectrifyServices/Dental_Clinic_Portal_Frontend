import { Textarea } from "@/components/ui/Textarea";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Calendar, Trash2, Clock, FileText, Loader2 } from "lucide-react";
import { useAvailableSlotsQuery } from "@/hooks/appointments/useAvailableSlotsQuery";

const getTodayInputValue = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().split("T")[0];
};

// Slots come from the API as "09:30 AM"; sessions store 24h "09:30".
const convert12to24 = (time12?: string) => {
  if (!time12) return "";
  const trimmed = time12.trim();
  if (!trimmed.includes(" ")) return trimmed;
  const [timePart, modifier] = trimmed.split(" ");
  const [hoursRaw, minutes] = timePart.split(":");
  if (!hoursRaw || !minutes || !modifier) return trimmed;
  let hours = hoursRaw === "12" ? 0 : parseInt(hoursRaw, 10);
  if (modifier.toUpperCase() === "PM") hours += 12;
  return `${String(hours).padStart(2, "0")}:${minutes}`;
};

interface SessionSlotPickerProps {
  doctorId: string;
  date: string;
  selectedTime: string;
  onSelect: (time24: string) => void;
}

// Same real-slot source as "Add Session" on an existing treatment: the
// selected doctor's availability for the chosen visit date.
function SessionSlotPicker({ doctorId, date, selectedTime, onSelect }: SessionSlotPickerProps) {
  const { data, isLoading } = useAvailableSlotsQuery(doctorId || null, date || null);

  const slots = (data?.data?.slots ?? []).map((slot) => {
    const time24 = convert12to24(slot.time);
    const slotDateTime = new Date(`${date}T${time24}:00`);
    const isPast =
      date === getTodayInputValue() &&
      !Number.isNaN(slotDateTime.getTime()) &&
      slotDateTime.getTime() < Date.now();
    return {
      time12: slot.time,
      time24,
      appointmentCount: slot.appointment_count || 0,
      isDisabled: slot.disabled === true || isPast,
    };
  });

  if (!date) {
    return <p className="text-xs text-muted-foreground">Select a visit date to load available slots.</p>;
  }

  const selectedIsValid = slots.some((sl) => sl.time24 === selectedTime && !sl.isDisabled);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Clock className="w-3 h-3 text-muted-foreground" />
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
          Available Slots
        </span>
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
      </div>
      {isLoading ? (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : slots.length > 0 ? (
        <>
          <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
            {slots.map((slot) => {
              const isSelected = selectedTime === slot.time24;
              return (
                <Button
                  key={slot.time24}
                  type="button"
                  disabled={slot.isDisabled}
                  onClick={() => !slot.isDisabled && onSelect(slot.time24)}
                  className={[
                    "h-9 rounded-xl border text-[11px] font-bold transition-all px-1",
                    isSelected
                      ? "bg-primary border-primary text-white hover:bg-primary"
                      : slot.isDisabled
                        ? "bg-red-50 border-red-100 text-red-300 line-through cursor-not-allowed hover:bg-red-50"
                        : "bg-white border-border text-foreground hover:bg-muted hover:border-primary/30",
                  ].join(" ")}
                >
                  {slot.time12} ({slot.appointmentCount})
                </Button>
              );
            })}
          </div>
          {!selectedIsValid && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
              Please pick one of the available slots above.
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">No slots available for the selected doctor and date.</p>
      )}
    </div>
  );
}

interface SessionPlannerSectionProps {
  sessions: unknown[];
  onAddSession: () => void;
  onRemoveSession: (id: string) => void;
  onUpdateSession: (id: string, updates: unknown) => void;
  baseDate: string;
  doctorId?: string;
  onCompleteSessionTrigger?: (session: unknown) => void;
  readOnly?: boolean;
}

export function SessionPlannerSection({
  sessions,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onAddSession,
  onRemoveSession,
  onUpdateSession,
  baseDate,
  doctorId,
  onCompleteSessionTrigger,
  readOnly = false,
}: SessionPlannerSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <Calendar className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">
              Treatment Sessions
            </h3>
            <p className="text-xs text-muted-foreground font-medium">
              Plan multiple visits for complex procedures
            </p>
          </div>
        </div>
        {/* 
        {!readOnly && (
          <Button
            type="button"
            onClick={onAddSession}
            className="bg-primary text-white px-4 py-2 rounded-xl hover:bg-primary/90 flex items-center text-sm font-semibold transition-all shadow-md shadow-primary/20 active:scale-95"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Session
          </Button>
        )}
        */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {sessions.map((session, index) => {
          const isCompleted = session.status?.toLowerCase() === "completed";
          const isSessionDisabled = readOnly || isCompleted;
          // With a doctor chosen, the start time comes from that doctor's real slots.
          const useSlots = Boolean(doctorId) && !isSessionDisabled;
          return (
            <div
              key={session.id}
              className={`p-5 rounded-2xl border transition-all hover:shadow-md relative group ${
                isCompleted
                  ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
                  : session.status === "in-progress"
                    ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
                    : session.status === "cancelled"
                      ? "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                      : "bg-muted/30 border-border"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                      isCompleted
                        ? "bg-emerald-600 text-white"
                        : session.status === "in-progress"
                          ? "bg-blue-600 text-white"
                          : session.isRequired
                            ? "bg-primary text-white"
                            : "bg-muted-foreground/40 text-white"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <Input
                    type="text"
                    value={session.name}
                    onChange={(e) =>
                      onUpdateSession(session.id, { name: e.target.value })
                    }
                    className="bg-transparent border-none p-0 focus:ring-0 text-sm font-bold text-foreground flex-1"
                    placeholder="Session Name"
                    disabled={isSessionDisabled}
                  />
                </div>
                <div className="flex items-center gap-1">
                  {!session.isRequired && (
                    <span className="text-[10px] px-2 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-semibold">
                      Optional
                    </span>
                  )}
                  {!readOnly && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => onRemoveSession(session.id)}
                      className="p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      disabled={(sessions.length === 1 && session.isRequired) || isCompleted}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {/* Visit Date */}
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    Visit Date
                  </Label>
                  <Input
                    type="date"
                    value={session.scheduledDate || session.suggestedDate}
                    onChange={(e) =>
                      onUpdateSession(session.id, {
                        scheduledDate: e.target.value,
                        visit_date: e.target.value,
                        isModified: true,
                      })
                    }
                    className="w-full px-3 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background outline-none text-sm"
                    min={baseDate}
                    disabled={isSessionDisabled}
                  />
                </div>

                {useSlots && doctorId && (
                  <SessionSlotPicker
                    doctorId={doctorId}
                    date={session.scheduledDate || session.suggestedDate || ""}
                    selectedTime={session.startTime || ""}
                    onSelect={(time24) =>
                      onUpdateSession(session.id, { startTime: time24, start_time: time24 })
                    }
                  />
                )}
                {!doctorId && !isSessionDisabled && (
                  <p className="text-[11px] text-muted-foreground">
                    Select an Assigned Doctor to see available slots.
                  </p>
                )}

                {/* Start Time & Duration */}
              <div className="grid grid-cols-2 gap-3">
                {!useSlots && (
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    Start Time
                  </Label>
                  <Select
                    value={session.startTime || "09:00"}
                    onValueChange={(val) =>
                      onUpdateSession(session.id, { startTime: val, start_time: val })
                    }
                    disabled={isSessionDisabled}
                  >
                    <SelectTrigger className="rounded-xl text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(() => {
                        const defaultTimes = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00"];
                        const currentVal = session.startTime || "09:00";
                        const times = [...defaultTimes];
                        if (currentVal && !times.includes(currentVal)) {
                          times.push(currentVal);
                        }
                        times.sort();
                        return times.map((t) => {
                          const [h, m] = t.split(":").map((str) => parseInt(str, 10));
                          const ampm = h < 12 ? "AM" : "PM";
                          const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
                          return (
                            <SelectItem key={t} value={t}>
                              {String(h12).padStart(2, "0")}:{String(m || 0).padStart(2, "0")} {ampm}
                            </SelectItem>
                          );
                        });
                      })()}
                    </SelectContent>
                  </Select>
                </div>
                )}
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    Duration (min)
                  </Label>
                  <Select
                    value={String(session.duration || 45)}
                    onValueChange={(val) =>
                      onUpdateSession(session.id, { duration: parseInt(val), duration_min: parseInt(val) })
                    }
                    disabled={isSessionDisabled}
                  >
                    <SelectTrigger className="rounded-xl text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="90">1.5 hours</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                      <SelectItem value="180">3 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

               {/* Session Fee & Status */}
              <div className="grid grid-cols-2 gap-3">
                {/* 
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <IndianRupee className="w-3 h-3" />
                    Session Fee (₹)
                  </Label>
                  <Input
                    type="number"
                    value={session.cost || 0}
                    onChange={(e) =>
                      onUpdateSession(session.id, {
                        cost: parseInt(e.target.value) || 0,
                        session_fee: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background outline-none text-sm"
                    min="0"
                    step="100"
                  />
                </div>
                */}
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 block">
                    Status
                  </Label>
                  <Select
                    value={session.status || "scheduled"}
                    onValueChange={(val) => {
                      if (val === "completed") {
                        if (onCompleteSessionTrigger) {
                          onCompleteSessionTrigger(session);
                        } else {
                          onUpdateSession(session.id, { status: val });
                        }
                      } else {
                        onUpdateSession(session.id, { status: val });
                      }
                    }}
                    disabled={isSessionDisabled}
                  >
                    <SelectTrigger className="rounded-xl text-sm capitalize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Clinical Objectives / Notes */}
              <div>
                <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3 h-3" />
                  Clinical Objectives
                </Label>
                <Textarea
                  value={session.notes || session.description || ""}
                  onChange={(e) =>
                    onUpdateSession(session.id, {
                      notes: e.target.value,
                      description: e.target.value,
                      clinical_objectives: e.target.value,
                    })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background outline-none text-sm resize-none"
                  placeholder="What will be done in this session? e.g., Diagnosis, X-ray, cleaning, filling..."
                  disabled={isSessionDisabled}
                />
              </div>

              {/* Work Done and Session Findings dropdown inputs are commented out here 
                  as they are now managed by the Complete Session Modal form popup. */}
              {/*
              {(session.status === "completed" || session.status === "in-progress") && (
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 block">
                    Work Done
                  </Label>
                  <Textarea
                    value={session.workDone || ""}
                    onChange={(e) =>
                      onUpdateSession(session.id, {
                        workDone: e.target.value,
                        work_done: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full px-3 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background outline-none text-sm resize-none"
                    placeholder="What was actually performed during this session?"
                  />
                </div>
              )}

              {session.status === "completed" && (
                <div>
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 block">
                    Session Findings
                  </Label>
                  <Textarea
                    value={session.findings || ""}
                    onChange={(e) =>
                      onUpdateSession(session.id, {
                        findings: e.target.value,
                        session_findings: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full px-3 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background outline-none text-sm resize-none"
                    placeholder="Clinical findings, observations, and notes from the session..."
                  />
                </div>
              )}
              */}
            </div>

            {/* Modified indicator */}
            {session.isModified && (
              <div className="mt-3 pt-2 border-t border-dashed border-border">
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                  ⚡ Modified from original plan
                </span>
              </div>
            )}
          </div>
        );
      })}
      </div>

      {/* Summary Section */}
      {sessions.length > 0 && (
        <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
          <div className="flex justify-between items-center text-sm">
            <span className="font-semibold text-foreground">Total Sessions:</span>
            <span className="font-bold text-primary">{sessions.length}</span>
          </div>
          <div className="flex justify-between items-center text-sm mt-1">
            <span className="font-semibold text-foreground">Total Cost:</span>
            <span className="font-bold text-primary">
              ₹{sessions.reduce((sum, s) => sum + (s.cost || 0), 0).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm mt-1">
            <span className="font-semibold text-foreground">Total Duration:</span>
            <span className="font-bold text-primary">
              {sessions.reduce((sum, s) => sum + (s.duration || 0), 0)} minutes
            </span>
          </div>
        </div>
      )}
    </div>
  );
}