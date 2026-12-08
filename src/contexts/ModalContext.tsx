import React, { createContext, useContext, useState, useCallback } from 'react';
import { toast } from '../components/ui';

interface ModalContextType {
  activeModal: string | null;
  setActiveModal: (modal: string | null) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedAppointment: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedAppointment: (apt: any) => void;

  selectedPatientId: string;
  setSelectedPatientId: (id: string) => void;

  selectedItemId: string;
  setSelectedItemId: (id: string) => void;

  // Which session inside selectedItemId's plan the Session Timeline modal
  // should land on — shared (not local to ModalRegistry) so other pages,
  // e.g. Appointments check-in, can open straight to a specific session.
  selectedSessionId: string | null;
  setSelectedSessionId: (id: string | null) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedEMRRecord: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedEMRRecord: (record: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedConsentForm: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedConsentForm: (form: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedStaffForSalary: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedStaffForSalary: (staff: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedPatientForDiagnose: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedPatientForDiagnose: (patient: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedItemForRestock: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSelectedItemForRestock: (item: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  preFilledPatientData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setPreFilledPatientData: (data: any) => void;

  patientFormType: 'normal' | 'person';
  setPatientFormType: (type: 'normal' | 'person') => void;

  parentPatientId: string;
  setParentPatientId: (id: string) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pendingCheckInAppt: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setPendingCheckInAppt: (appt: any) => void;

  isFollowUpBooking: boolean;
  setIsFollowUpBooking: (val: boolean) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bookedFollowUp: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setBookedFollowUp: (followUp: any) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  draftConsultations: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setDraftConsultations: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleDraftUpdate: (patientId: string, data: any) => void;

  doctorAvailability: Record<string, boolean>;
  setDoctorAvailability: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;

  whatsappPhone: string | null;
  setWhatsappPhone: (phone: string | null) => void;
  whatsappPatientName: string | null;
  setWhatsappPatientName: (name: string | null) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toast: any;
  showToast: (message: string, type?: 'success' | 'error') => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  confirmConfig: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setConfirmConfig: React.Dispatch<React.SetStateAction<any>>;
  showConfirm: (title: string, message: string, onConfirm: () => void, confirmLabel?: string, variant?: string, toastMessage?: string) => void;
  confirmDelete: (title: string, message: string, onConfirm: () => void) => void;
}

const ModalContext = createContext<ModalContextType | null>(null);

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedEMRRecord, setSelectedEMRRecord] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedConsentForm, setSelectedConsentForm] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedStaffForSalary, setSelectedStaffForSalary] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedPatientForDiagnose, setSelectedPatientForDiagnose] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedItemForRestock, setSelectedItemForRestock] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [preFilledPatientData, setPreFilledPatientData] = useState<any>(null);
  const [patientFormType, setPatientFormType] = useState<'normal' | 'person'>('normal');
  const [parentPatientId, setParentPatientId] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [pendingCheckInAppt, setPendingCheckInAppt] = useState<any>(null);
  const [isFollowUpBooking, setIsFollowUpBooking] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [bookedFollowUp, setBookedFollowUp] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [draftConsultations, setDraftConsultations] = useState<Record<string, any>>({});
  const [doctorAvailability, setDoctorAvailability] = useState<Record<string, boolean>>(
    {}
  );
  const [whatsappPhone, setWhatsappPhone] = useState<string | null>(null);
  const [whatsappPatientName, setWhatsappPatientName] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [confirmConfig, setConfirmConfig] = useState<any>({
    show: false, title: '', message: '', onConfirm: () => {}, confirmLabel: 'Confirm', variant: 'primary', toastMessage: '', isLoading: false
  });

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'success') {
      toast.success(message);
    } else {
      toast.error(message);
    }
  }, []);

  const showConfirm = useCallback(
    (title: string, message: string, onConfirm: () => void | Promise<void>, confirmLabel = 'Confirm', variant = 'primary', toastMessage?: string) => {
      setConfirmConfig({
        show: true,
        title,
        message,
        confirmLabel,
        variant,
        isLoading: false,
        onConfirm: async () => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setConfirmConfig((prev: any) => ({ ...prev, isLoading: true }));
          try {
            await onConfirm();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setConfirmConfig((prev: any) => ({ ...prev, show: false, isLoading: false }));
            if (toastMessage) {
              showToast(toastMessage, 'success');
            }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } catch (error: any) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setConfirmConfig((prev: any) => ({ ...prev, show: false, isLoading: false }));
            const apiError = 
              error?.response?.data?.message || 
              error?.response?.data?.responseStatusList?.statusList?.[0]?.statusDesc ||
              error?.status?.statusDesc || 
              error?.response?.data?.status?.statusDesc || 
              error?.message || 
              "Failed to complete action";
            showToast(apiError, 'error');
          }
        },
      });
    },
    [showToast]
  );

  const confirmDelete = useCallback(
    (title: string, message: string, onConfirm: () => void) => {
      showConfirm(title, message, onConfirm, 'Delete', 'danger', 'Record deleted successfully!');
    },
    [showConfirm]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleDraftUpdate = useCallback((patientId: string, data: any) => {
    setDraftConsultations(prev => {
      if (JSON.stringify(prev[patientId]) === JSON.stringify(data)) return prev;
      return { ...prev, [patientId]: data };
    });
  }, []);

  return (
    <ModalContext.Provider
      value={{
        activeModal, setActiveModal,
        selectedAppointment, setSelectedAppointment,
        selectedPatientId, setSelectedPatientId,
        selectedItemId, setSelectedItemId,
        selectedSessionId, setSelectedSessionId,
        selectedEMRRecord, setSelectedEMRRecord,
        selectedConsentForm, setSelectedConsentForm,
        selectedStaffForSalary, setSelectedStaffForSalary,
        selectedPatientForDiagnose, setSelectedPatientForDiagnose,
        selectedItemForRestock, setSelectedItemForRestock,
        preFilledPatientData, setPreFilledPatientData,
        patientFormType, setPatientFormType,
        parentPatientId, setParentPatientId,
        pendingCheckInAppt, setPendingCheckInAppt,
        isFollowUpBooking, setIsFollowUpBooking,
        bookedFollowUp, setBookedFollowUp,
        draftConsultations, setDraftConsultations, handleDraftUpdate,
        doctorAvailability, setDoctorAvailability,
        whatsappPhone, setWhatsappPhone,
        whatsappPatientName, setWhatsappPatientName,
        toast: null, showToast,
        confirmConfig, setConfirmConfig, showConfirm, confirmDelete,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useModal(): ModalContextType {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useModal must be used within ModalProvider');
  return ctx;
}
