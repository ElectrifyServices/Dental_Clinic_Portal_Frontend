import { useMemo, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAppointmentsListQuery } from './appointments/useAppointmentsListQuery';
import { useDeleteAppointmentMutation } from './appointments/useDeleteAppointmentMutation';
import { useMarkNoShowMutation } from './appointments/useMarkNoShowMutation';
import { useRestoreAppointmentStatusMutation } from './appointments/useRestoreAppointmentStatusMutation';
import { useDebounce } from './useDebounce';
import { toast } from '../components/ui';

interface AppointmentRaw {
  [key: string]: unknown;
  id?: unknown;
  patient_name?: unknown;
  patientName?: unknown;
  patient_phone?: unknown;
  patientPhone?: unknown;
  doctor?: { name?: unknown; id?: unknown };
  doctorName?: unknown;
  date?: unknown;
  start_time_ist?: unknown;
  start_time?: unknown;
  time?: unknown;
  specific_treatment?: unknown;
  treatment?: unknown;
  treatment_type?: unknown;
  treatmentType?: unknown;
  treatment_cost?: unknown;
  cost?: unknown;
  fee?: unknown;
  status?: string;
  concern?: unknown;
  patientConcern?: unknown;
  notes?: unknown;
  doctor_id?: unknown;
  patient_id?: unknown;
  slot_duration_mins?: unknown;
  duration?: unknown;
}

interface PaginationInfo {
  current_page: number;
  page_limit: number;
  total_items: number;
  total_pages: number;
}

interface ApiEnvelope {
  pagination?: PaginationInfo;
  appointments?: AppointmentRaw[];
  data?: AppointmentRaw[] & { pagination?: PaginationInfo; appointments?: AppointmentRaw[]; data?: AppointmentRaw[] };
  responseObject?: { data?: { pagination?: PaginationInfo } };
}

interface ApiError {
  response?: { data?: { message?: string } };
  message?: string;
}

export function useAppointmentData(params?: { enabled?: boolean; loadAll?: boolean; includeNoShow?: boolean }) {
  const queryClient = useQueryClient();
  const [apptSearch, setApptSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [apptFilter, setApptFilter] = useState('all');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [endDate, setEndDate] = useState<string>("");

  const debouncedSearch = useDebounce(apptSearch, 500);

  const apptFilters = useMemo(() => {
    const f: Record<string, string[]> = {};
    if (selectedDate && apptFilter !== 'week' && apptFilter !== 'all') {
      f.date = [selectedDate];
    }
    if (apptFilter === 'today') {
      const d = new Date();
      f.date = [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`];
    }
    if (selectedDoctorId) {
      f.doctor_id = [selectedDoctorId];
    }
    if (startDate && !params?.loadAll) {
      f.startDate = [startDate];
    }
    if (endDate && !params?.loadAll) {
      f.endDate = [endDate];
    }
    return f;
  }, [selectedDate, apptFilter, selectedDoctorId, startDate, endDate, params?.loadAll]);

  const isEnabled = useMemo(() => {
    if (params?.enabled === false) return false;
    const path = window.location.pathname;
    const isExcluded = path.includes('/inventory') || path.includes('/profit-sharing') || path.includes('/staff') || path.includes('/membership') || path.includes('/consent') || path.includes('/treatments');
    return !isExcluded;
  }, [params?.enabled]);

  const [page, setPage] = useState(params?.page || 1);
  const [limit, setLimit] = useState(params?.limit || 1000);

  const { data: apiResponse } = useAppointmentsListQuery({
    page,
    limit,
    search: debouncedSearch || undefined,
    filters: apptFilters,
  }, { enabled: isEnabled, refetchOnMount: 'always' });

  const pagination = useMemo(() => {
    if (apiResponse && (apiResponse as ApiEnvelope).pagination) {
      return (apiResponse as ApiEnvelope).pagination;
    }
    if (apiResponse && (apiResponse as ApiEnvelope).data?.pagination) {
      return (apiResponse as ApiEnvelope).data!.pagination;
    }
    if (apiResponse && (apiResponse as ApiEnvelope).responseObject?.data?.pagination) {
      return (apiResponse as ApiEnvelope).responseObject!.data!.pagination;
    }
    
    // Fallback if not found
    return {
      current_page: page,
      page_limit: limit,
      total_items: 0,
      total_pages: 0
    };
  }, [apiResponse, page, limit]);

  const { data: noShowApiResponse } = useAppointmentsListQuery({
    page: 1,
    limit: 1000,
    search: debouncedSearch || undefined,
    filters: { ...apptFilters, list_no_show: ["true"] },
  }, { enabled: isEnabled && !!params?.includeNoShow, refetchOnMount: 'always' });

  const { mutateAsync: deleteAppointment } = useDeleteAppointmentMutation();
  const { mutateAsync: markNoShow } = useMarkNoShowMutation();

  const { mutateAsync: restoreStatus } = useRestoreAppointmentStatusMutation();

  const parseAppointments = (response: unknown) => {
    let rawList: AppointmentRaw[] = [];
    if (Array.isArray(response)) {
      rawList = response as AppointmentRaw[];
    } else if (response && Array.isArray((response as ApiEnvelope).appointments)) {
      rawList = (response as ApiEnvelope).appointments!;
    } else if (response && Array.isArray((response as ApiEnvelope).data?.appointments)) {
      rawList = (response as ApiEnvelope).data!.appointments!;
    } else if (response && Array.isArray((response as ApiEnvelope).data?.data)) {
      rawList = (response as ApiEnvelope).data!.data!;
    } else if (response && Array.isArray((response as ApiEnvelope).data)) {
      rawList = (response as ApiEnvelope).data!;
    }

    return rawList.map((a) => ({
      ...a,
      id: a.id,
      patientName: a.patient_name || a.patientName,
      patientPhone: a.patient_phone || a.patientPhone,
      doctorName: a.doctor?.name || a.doctorName || "Doctor",
      date: a.date,
      time: a.start_time_ist || a.start_time || a.time,
      treatment: a.specific_treatment || a.treatment || "",
      treatmentType: a.treatment_type || a.treatmentType || "",
      fee: a.treatment_cost || a.cost || a.fee || 0,
      cost: a.treatment_cost || a.cost || 0,
      status: (a.status || "scheduled").toLowerCase().replace(/_/g, "-"),
      patientConcern: a.concern || a.patientConcern || "",
      concern: a.concern,
      notes: a.notes,
      doctorId: a.doctor_id || a.doctor?.id,
      patientId: a.patient_id,
      duration: a.slot_duration_mins || a.duration || 15,
    }));
  };

  const appointments = useMemo(() => parseAppointments(apiResponse), [apiResponse]);
  const noShowAppointments = useMemo(() => parseAppointments(noShowApiResponse), [noShowApiResponse]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleSaveAppointment = (appointment: unknown) => {
    // This is handled by mutations now, but keeping dummy functions for backwards compatibility of context definition
  };

  const handleDeleteAppointment = async (id: string) => {
    await deleteAppointment({ id });
  };

  const handleUpdateAppointmentStatus = async (id: string, status: string, cancelledReason?: string) => {
    if (status === 'no-show') {
      try {
        await markNoShow({ id, cancelled_reason: cancelledReason || "" });
        toast.success("Appointment marked as No-Show!");
      } catch (e) {
        const err = e as ApiError;
        toast.error(err?.response?.data?.message || err?.message || "Failed to mark as no-show");
      }
    } else {
      try {
        const statusMap: Record<string, string> = {
          'scheduled': 'BOOKED',
          'booked': 'BOOKED',
          'checked-in': 'CHECKED_IN',
          'completed': 'COMPLETED',
          'cancelled': 'CANCELLED',
          'no-show': 'NO_SHOW',
        };
        const apiStatus = statusMap[status] || status.toUpperCase().replace(/-/g, '_');
        await restoreStatus({ id, status: apiStatus });
        toast.success(`Appointment status updated to ${status}!`);
      } catch (e) {
        const err = e as ApiError;
        toast.error(err?.response?.data?.message || err?.message || "Failed to update status");
      }
    }
  };

  const refetchAppointments = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['appointments'] });
  }, [queryClient]);

  return {
    appointments,
    pagination,
    page,
    setPage,
    limit,
    setLimit,
    noShowAppointments,
    apptSearch,
    setApptSearch,
    apptFilters,
    selectedDate,
    setSelectedDate,
    apptFilter,
    setApptFilter,
    selectedDoctorId,
    setSelectedDoctorId,
    handleSaveAppointment,
    handleDeleteAppointment,
    handleUpdateAppointmentStatus,
    refetchAppointments,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
  };
}



