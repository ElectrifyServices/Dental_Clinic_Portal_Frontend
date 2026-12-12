import React, { useState } from "react";
import { CalendarCheck, Stethoscope, Check, Ban } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BlockTimeModal } from "./BlockTimeModal";
import { useAuth } from "@/contexts/AuthContext";

interface BookingSlotsProps {
  selectedDoctorId: string | null;
  selectedDoctorName?: string;
  /** "YYYY-MM-DD" — required to open Block Time */
  selectedDate?: string;
  selectedTime: string | null;
  setSelectedTime: (time: string | null) => void;
  availableSlots: unknown[];
  isLoading?: boolean;
  onBookAppointment?: (doctorId: string, time: string) => void;
}

export const BookingSlots: React.FC<BookingSlotsProps> = ({
  selectedDoctorId,
  selectedDoctorName,
  selectedDate,
  selectedTime,
  setSelectedTime,
  availableSlots,
  isLoading,
  onBookAppointment,
}) => {
  const [showBlockTime, setShowBlockTime] = useState(false);
  const { state: authState } = useAuth();
  const isDoctorRole = (authState.user?.role || "").toLowerCase() === "doctor";

  return (
    <div className={`bg-card rounded-2xl border border-border p-5 shadow-sm transition-all duration-300 ${selectedDoctorId ? "opacity-100 h-[300px]" : "opacity-50 h-[120px] pointer-events-none"}`}>
      {selectedDoctorId ? (
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-foreground tracking-tight">Available Slots</h3>
            </div>
            {selectedDate && (
              <Button
                variant="ghost"
                onClick={() => setShowBlockTime(true)}
                className="h-7 px-2 rounded-lg text-[10px] font-bold text-red-600 hover:bg-red-50 gap-1"
              >
                <Ban className="w-3.5 h-3.5" />
                Block Time
              </Button>
            )}
          </div>

          {showBlockTime && selectedDoctorId && selectedDate && (
            <BlockTimeModal
              doctorId={selectedDoctorId}
              doctorName={selectedDoctorName}
              date={selectedDate}
              onClose={() => setShowBlockTime(false)}
            />
          )}

          <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-2 custom-scrollbar p-1">
            {isLoading ? (
              <div className="col-span-3 py-6 text-center">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Loading slots...</p>
              </div>
            ) : availableSlots.length > 0 ? (
              availableSlots.map((slot, idx) => {
                const isApiDisabled = slot.disabled === true;
                // A doctor may still select an already-booked slot to
                // double-book it from this UI; the backend only honors the
                // override when the logged-in staff's role is "doctor", so
                // this is purely a visual affordance here. Past slots stay
                // unselectable for everyone — that's not a conflict, it's an
                // elapsed time.
                const canOverride = isApiDisabled && isDoctorRole && !slot.isPast;
                const isDisabled = slot.isPast || (isApiDisabled && !canOverride);
                return (
                  <Button
                    key={idx}
                    disabled={isDisabled}
                    onClick={() => !isDisabled && setSelectedTime(slot.time24)}
                    title={
                      canOverride
                        ? "This slot is already booked — select to double-book anyway"
                        : isApiDisabled
                          ? "This slot is blocked"
                          : slot.isPast
                            ? "Past slot"
                            : undefined
                    }
                    className={`py-2 rounded-xl text-[9px] font-bold text-center border transition-all relative
                      ${selectedTime === slot.time24 ? "bg-primary border-primary text-white shadow-md scale-[0.98]" :
                        canOverride ? "bg-amber-50 text-amber-700 border-amber-300 hover:border-amber-400 hover:bg-amber-100 line-through" :
                        isApiDisabled ? "bg-red-50 text-red-400 border-red-200 cursor-not-allowed line-through opacity-70" :
                        isDisabled ? "bg-muted text-muted-foreground/20 border-transparent cursor-not-allowed" :
                          "bg-emerald-50 text-emerald-700 border-emerald-100 hover:border-emerald-200 hover:bg-emerald-100"}`}
                  >
                    {slot.time12} {!isApiDisabled && `(${slot.appointmentCount})`}
                  </Button>
                );
              })
            ) : (
              <div className="col-span-3 py-6 text-center">
                <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">No slots available</p>
              </div>
            )}
          </div>

          <Button
            disabled={!selectedTime}
            onClick={() => selectedTime && onBookAppointment?.(selectedDoctorId, selectedTime)}
            className="w-full mt-4 h-12 rounded-2xl font-bold text-xs gap-2 shadow-lg shadow-primary/10"
          >
            Confirm Selection
            <Check className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-center py-6 opacity-30">
          <Stethoscope className="w-8 h-8 text-muted-foreground/40 mb-2" />
          <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">Select specialist first</p>
        </div>
      )}
    </div>
  );
};
