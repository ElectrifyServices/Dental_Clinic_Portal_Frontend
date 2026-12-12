/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Trash2, Edit2, Upload, Building2, User,
  Users, Phone,
  MoreHorizontal,
  MessageCircle, Activity, Ban, Wallet,
  Link2, X, Eye, RefreshCw,
} from 'lucide-react';
import { CorporateEmployee, CorporatePlan, CoverageType } from '../../types';
import {
  DataTable, Pagination, PlanBadge, ConfirmModal, Modal,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, Button, SearchInput, FilterTabs,
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Loading,
} from '../ui';
import { useDeleteEmployeeMutation } from '../../hooks/corporate/useDeleteEmployeeMutation';
import { useEmployeesQuery } from '../../hooks/corporate/useEmployeesQuery';
import { useUpdateEmployeeStatusMutation } from '../../hooks/corporate/useUpdateEmployeeStatusMutation';
import { useRegenerateInvoiceMutation } from '../../hooks/corporate/useRegenerateInvoiceMutation';
import { useModal } from '../../contexts/ModalContext';
import { EmployeeImportTab } from './Employee/EmployeeImportTab';
import { EmployeeFormModal } from './Employee/EmployeeFormModal';
import { ChangePlanModal } from './Employee/ChangePlanModal';
import { getDependentsByMember } from '../../hooks/corporate/dependentStorage';
import { useQueryClient } from '@tanstack/react-query';
import { EmployeeDependentFormModal } from './Employee/EmployeeDependentFormModal';
import { MemberCard } from './Employee/MemberCard';
import { WhatsAppHistoryModal } from './Employee/WhatsAppHistoryModal';
import { BenefitUsageModal } from './Employee/BenefitUsageModal';
import { MemberDetailsModal } from './Employee/MemberDetailsModal';
import { RenewMemberModal } from './Employee/RenewMemberModal';
import { isRenewable } from '../../utils/membershipRenewal';
import { CancelMembershipModal } from './Employee/CancelMembershipModal';
import { RecordRefundModal } from './Employee/RecordRefundModal';
import { LinkFamilyModal } from './Employee/LinkFamilyModal';
import { formatPhoneWithCountryCode } from '../../utils/phoneUtils';

interface EmployeeManagementProps {
  employees: CorporateEmployee[];
  plans: CorporatePlan[];
  onSave: (emp: CorporateEmployee) => void;
  onDelete: (id: string) => void;
  onBulkSave: (emps: CorporateEmployee[]) => void;
  onChangePlan: (empId: string, newPlanId: string, newPlanName: string) => void;
  onGoToRegister?: () => void;
}

export function EmployeeManagement({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  employees, plans, onSave, onDelete, onBulkSave, onChangePlan, onGoToRegister,
}: EmployeeManagementProps) {
  const queryClient = useQueryClient();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { showToast, confirmDelete, showConfirm, setActiveModal, setWhatsappPhone, setWhatsappPatientName } = useModal();

  const deleteEmployeeMutation = useDeleteEmployeeMutation();
  const updateStatusMutation = useUpdateEmployeeStatusMutation();
  const regenerateInvoiceMutation = useRegenerateInvoiceMutation();

  const [tab, setTab] = useState<'list' | 'import'>('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [planTypeFilter, setPlanTypeFilter] = useState<'all' | 'corporate' | 'individual'>('all');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const handlePerPageChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const [showForm, setShowForm] = useState(false);
  const [editEmp, setEditEmp] = useState<CorporateEmployee | null>(null);
  const [changePlanEmp, setChangePlanEmp] = useState<CorporateEmployee | null>(null);
  const [deleteEmp, setDeleteEmp] = useState<CorporateEmployee | null>(null);
  const [cancelMembershipEmp, setCancelMembershipEmp] = useState<CorporateEmployee | null>(null);
  const [recordRefundEmp, setRecordRefundEmp] = useState<CorporateEmployee | null>(null);
  const [addDependentEmp, setAddDependentEmp] = useState<CorporateEmployee | null>(null);
  const [editDep, setEditDep] = useState<any | null>(null);
  const [deleteDep, setDeleteDep] = useState<any | null>(null);
  const [expandedRowIds, setExpandedRowIds] = useState<Set<string>>(new Set());
  const [viewDependentsEmpId, setViewDependentsEmpId] = useState<string | null>(null);
  const [whatsappHistoryEmp, setWhatsappHistoryEmp] = useState<CorporateEmployee | null>(null);
  const [benefitUsageEmp, setBenefitUsageEmp] = useState<CorporateEmployee | null>(null);
  const [viewMemberEmp, setViewMemberEmp] = useState<CorporateEmployee | null>(null);
  const [renewEmp, setRenewEmp] = useState<CorporateEmployee | null>(null);
  const [statusToggleEmp, setStatusToggleEmp] = useState<CorporateEmployee | null>(null);
  const [statusToggleDep, setStatusToggleDep] = useState<any | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkSelectedIds, setLinkSelectedIds] = useState<Set<string>>(new Set());
  // Selected member objects, kept separately from `apiMembers` (which only
  // holds whatever page/search is currently fetched) — otherwise searching
  // for a different member replaces `apiMembers` and a previously selected
  // member (no longer in the current list) disappears from the Link modal.
  const [linkSelectedMembers, setLinkSelectedMembers] = useState<Map<string, CorporateEmployee>>(new Map());
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showExitLinkConfirm, setShowExitLinkConfirm] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  // Link as Family: members of different plans cannot be linked together, so
  // once someone is selected the list is limited to members of that same plan.
  const linkFirstSelected = Array.from(linkSelectedMembers.values())[0];
  const linkPlanId = linkMode ? linkFirstSelected?.corporatePlanId : undefined;

  // The locked plan changes the result set, so go back to the first page.
  useEffect(() => {
    setPage(1);
  }, [linkPlanId]);

  const queryFilters = useMemo(() => {
    const filters: any = {};

    if (planTypeFilter === 'corporate') {
      filters.plan_type = ['COMPANY'];
    } else if (planTypeFilter === 'individual') {
      filters.plan_type = ['INDIVIDUAL'];
    }

    if (selectedPlanFilter !== 'all') {
      filters.plan_id = [selectedPlanFilter];
    }

    if (statusFilter !== 'all') {
      filters.membership_status = [statusFilter];
    }

    if (linkPlanId) {
      filters.plan_id = [linkPlanId];
    }

    return filters;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planTypeFilter, selectedPlanFilter, statusFilter, linkPlanId, plans]);

  const { data: employeesData, isLoading: employeesLoading, refetch } = useEmployeesQuery({
    search: debouncedSearch,
    page,
    limit,
    filters: queryFilters,
  });

  useEffect(() => {
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      refetch();
    };
    window.addEventListener('plan_dependents_changed', handler);
    return () => window.removeEventListener('plan_dependents_changed', handler);
  }, [refetch, queryClient]);

  const apiMembers: CorporateEmployee[] = useMemo(() => {
    let arr: any[] = [];
    if (Array.isArray(employeesData)) arr = employeesData;
    else if (Array.isArray(employeesData?.data)) arr = employeesData.data;
    else if (Array.isArray(employeesData?.data?.data)) arr = employeesData.data.data;
    else if (Array.isArray(employeesData?.data?.employees)) arr = employeesData.data.employees;
    else if (Array.isArray(employeesData?.employees)) arr = employeesData.employees;

    // A family member can now be linked to a plan different from the head's
    // own plan (via Link as Family), so each dependent's own active
    // enrollment must be resolved the same way the head's is — it can no
    // longer be assumed to match the head's plan.
    interface EnrollmentLike {
      status?: string;
      plan_id?: string;
      enrollment_date?: string;
      expiry_date?: string;
      plan?: { plan_name?: string; company_name?: string; family_coverage_limit?: number; valid_till?: string };
    }
    // Nothing in the backend flips a member to EXPIRED when the date passes,
    // but billing already stops benefits then. Show it as Expired here too
    // (display only — the stored status is not changed).
    const displayStatus = (status: string, enrollment?: EnrollmentLike) => {
      if (status !== 'ACTIVE' || !enrollment || enrollment.status !== 'ACTIVE') return status;
      const now = Date.now();
      const ends = [enrollment.expiry_date, enrollment.plan?.valid_till]
        .filter(Boolean)
        .map((d) => new Date(d as string).getTime());
      return ends.some((t) => t < now) ? 'EXPIRED' : status;
    };
    const resolveActivePlan = (member: { enrollments?: EnrollmentLike[] }) => {
      const enrollments = member.enrollments ?? [];
      const activeEnrollment = enrollments.find((en) => en.status === 'ACTIVE') ?? enrollments[0];
      const planInfo = activeEnrollment?.plan ?? {};
      const planId = activeEnrollment?.plan_id || '';
      return {
        planId,
        planName: planInfo.plan_name || plans.find(p => p.id === planId)?.name || '',
        planInfo,
        activeEnrollment,
      };
    };

    return arr.map((e: any) => {
      const { planId, planName, planInfo, activeEnrollment } = resolveActivePlan(e);

      return {
        id: e.id,
        employeeId: e.id || '', // No emp_id provided in new json
        name: e.name,
        phone: e.phone,
        country_code: e.country_code || e.countryCode || '',
        email: e.email,
        gender: e.gender?.toLowerCase() || 'male',
        dateOfBirth: e.date_of_birth,
        designation: '',
        department: '',
        companyName: planInfo.company_name || '',
        corporatePlanId: planId,
        corporatePlanName: planName,
        enrolledAt: activeEnrollment?.enrollment_date || e.created_at || new Date().toISOString(),
        eligible_date: activeEnrollment?.enrollment_date || e.created_at || new Date().toISOString(),
        expiryDate: activeEnrollment?.expiry_date,
        isActive: e.status === 'ACTIVE',
        status: displayStatus(e.status, activeEnrollment),
        patientId: e.patient_id || undefined,
        coverageType: (e.family_members?.length > 0 ? 'family' : 'self') as CoverageType,
        dependents: (e.family_members || getDependentsByMember(e.id)).map((dep) => {
          const depPlan = resolveActivePlan(dep);
          return {
            ...dep,
            // Same display rule as the head: expired by date shows as Expired.
            status: displayStatus(dep.status, depPlan.activeEnrollment),
            corporatePlanId: depPlan.planId,
            corporatePlanName: depPlan.planName,
          };
        }),
        familyCoverageLimit: planInfo.family_coverage_limit || 0,
      };
    });
  }, [employeesData, plans]);

  const selectedEmp = useMemo(() => apiMembers.find(e => e.id === viewDependentsEmpId), [apiMembers, viewDependentsEmpId]);

  const totalItems = useMemo(() => {
    if (!employeesData) return 0;
    const explicitTotal = 
      employeesData.totalItems ??
      employeesData.total ??
      employeesData.responseObject?.total ??
      employeesData.data?.total ??
      employeesData.meta?.total ??
      employeesData.pagination?.total_items ??
      employeesData.pagination?.total ??
      employeesData.data?.pagination?.total_items ??
      employeesData.data?.pagination?.total;

    if (explicitTotal !== undefined && explicitTotal !== null) {
      return explicitTotal;
    }

    if (apiMembers.length === limit) {
      return page * limit + 1; // Assume next page exists
    }

    return (page - 1) * limit + apiMembers.length;
  }, [employeesData, apiMembers.length, limit, page]);

  const explicitTotalPages = 
    employeesData?.pagination?.total_pages ??
    employeesData?.pagination?.totalPages ?? 
    employeesData?.data?.pagination?.total_pages ??
    employeesData?.data?.pagination?.totalPages;
  const totalPages = explicitTotalPages ?? Math.max(1, Math.ceil(totalItems / limit));
  const pagedMembers = apiMembers.length > limit ? apiMembers.slice((page - 1) * limit, page * limit) : apiMembers;

  // Safety net: the list is already limited to the locked plan by the server
  // (see queryFilters), this only guards against stray rows.
  const displayMembers = linkPlanId
    ? pagedMembers.filter(m => m.corporatePlanId === linkPlanId)
    : pagedMembers;

  const planTypeTabs = [
    { key: 'all', label: 'All Members' },
    { key: 'corporate', label: 'Corporate Plans' },
    { key: 'individual', label: 'Individual Plans' },
  ];

  const handlePlanTypeChange = (val: string) => {
    setPlanTypeFilter(val as any);
    setSelectedPlanFilter('all');
    setPage(1);
  };

  const availablePlanOptions = useMemo(() => {
    let filteredPlans = plans.filter(p => p.isActive);
    if (planTypeFilter === 'corporate') {
      filteredPlans = filteredPlans.filter(p => p.planCategory !== 'individual');
    } else if (planTypeFilter === 'individual') {
      filteredPlans = filteredPlans.filter(p => p.planCategory === 'individual');
    }
    return filteredPlans.map(p => ({ value: p.id, label: `${p.name} (${p.code})` }));
  }, [plans, planTypeFilter]);

  const handleDelete = async () => {
    if (!deleteEmp) return;
    try {
      await deleteEmployeeMutation.mutateAsync({ id: deleteEmp.id });
      queryClient.invalidateQueries({ queryKey: ['corporatePlans'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      onDelete(deleteEmp.id);
      refetch();
      setDeleteEmp(null);
    } catch (e: any) {
      const d = e.response?.data || e;
      const msg = d?.responseStatusList?.statusList?.[0]?.statusDesc || d?.statusDesc || d?.message || e.message || 'Failed to remove member';
      showToast(msg, 'error');
    }
  };

  const handleDeleteDependent = async () => {
    if (!deleteDep) return;
    try {
      await deleteEmployeeMutation.mutateAsync({ id: deleteDep.id });
      queryClient.invalidateQueries({ queryKey: ['corporatePlans'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['member'] });
      showToast("Family member removed successfully", "success");
      refetch();
      setDeleteDep(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to remove family member", "error");
    }
  };

  const handleResendInvoice = async (emp: CorporateEmployee) => {
    if (!emp.corporatePlanId) {
      showToast('No plan associated with this member', 'error');
      return;
    }
    try {
      await regenerateInvoiceMutation.mutateAsync({
        memberId: emp.id,
        plan_id: emp.corporatePlanId,
      });
      showToast(`Invoice resent successfully for ${emp.name}`, 'success');
    } catch (e: any) {
      const d = (e as any).response?.data || e;
      const msg = d?.responseStatusList?.statusList?.[0]?.statusDesc || d?.statusDesc || d?.message || (e as any).message || 'Failed to resend invoice';
      showToast(msg, 'error');
    }
  };

  // A family member keeps its own enrollment, so Renew is judged on that one.
  const isDepRenewable = (dep: any) => {
    const enrollments: any[] = dep?.enrollments || [];
    const enrollment = enrollments.find((en) => en.status === 'ACTIVE') ?? enrollments[0];
    return isRenewable(enrollment?.expiry_date, enrollment?.status === 'CANCELLED' ? 'CANCELLED' : dep?.status);
  };

  const handleRowClick = (emp: CorporateEmployee) => {
    setExpandedRowIds(prev => {
      const next = new Set(prev);
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      next.has(emp.id) ? next.delete(emp.id) : next.add(emp.id);
      return next;
    });
  };

  const renderExpandedRow = (emp: CorporateEmployee) => {
    if (!emp.dependents?.length) {
      return (
        <div className="p-4 text-center text-muted-foreground text-sm">
          No family members added yet.
        </div>
      );
    }

    const dependentColumns = [
      {
        key: 'name',
        header: 'Name',
        render: (dep: any) => <span className="font-bold text-foreground text-sm">{dep.name}</span>,
      },
      {
        key: 'relationship',
        header: 'Relation',
        render: (dep: any) => <span className="text-xs text-muted-foreground">{dep.relationship_type || dep.relationship}</span>,
      },
      {
        key: 'plan',
        header: 'Plan',
        render: (dep) => {
          const plan = plans.find(p => p.id === dep.corporatePlanId);
          if (plan) return <PlanBadge name={plan.name} code={plan.code} color={plan.color} />;
          if (dep.corporatePlanName) return <span className="text-sm font-semibold">{dep.corporatePlanName}</span>;
          return <span className="text-xs text-muted-foreground/60 italic">No plan</span>;
        },
      },
      {
        key: 'contact',
        header: 'Contact',
        render: (dep: any) => dep.phone ? (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Phone className="w-3 h-3 opacity-60" /> {formatPhoneWithCountryCode(dep.phone, dep.country_code || dep.countryCode)}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground/40 italic">—</span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (dep: any) => {
          const isDepActive = dep.status === 'ACTIVE' || (dep.status === undefined && dep.isActive !== false);
          const isDepExpired = dep.status === 'EXPIRED';
          const isDepCancelled = dep.status === 'CANCELLED';
          const isDepLocked = isDepExpired || isDepCancelled;
          return (
            <Button
              onClick={async (ev) => {
                ev.stopPropagation();
                if (isDepLocked) return;
                setStatusToggleDep(dep);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border h-auto uppercase tracking-wide transition-all ${
                isDepCancelled
                  ? 'bg-violet-50 text-violet-700 border-violet-200 cursor-not-allowed'
                  : isDepExpired
                    ? 'bg-rose-50 text-rose-600 border-rose-200 cursor-not-allowed'
                    : isDepActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
              }`}
              disabled={isDepLocked || (updateStatusMutation as any).isPending}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${
                isDepCancelled ? 'bg-violet-500' : isDepExpired ? 'bg-rose-500' : isDepActive ? 'bg-emerald-500' : 'bg-muted-foreground/40'
              }`} />
              {isDepCancelled ? 'Cancelled' : isDepExpired ? 'Expired' : isDepActive ? 'Active' : 'Inactive'}
            </Button>
          );
        },
      },
      {
        key: 'actions',
        header: 'ACTION',
        align: 'right' as const,
        render: (dep: any) => (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg hover:text-primary hover:border-primary/30"
              title="View"
              onClick={(ev) => {
                ev.stopPropagation();
                setViewMemberEmp(dep);
              }}
            >
              <Eye className="w-3.5 h-3.5" />
            </Button>
            {isDepRenewable(dep) && (
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg hover:text-emerald-600 hover:border-emerald-300"
                title="Renew"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setRenewEmp(dep);
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg hover:text-blue-600 hover:border-blue-300"
              title="Uses benefits"
              onClick={(ev) => {
                ev.stopPropagation();
                setBenefitUsageEmp({ ...dep, parentPhone: emp.phone });
              }}
            >
              <Activity className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg hover:text-primary hover:border-primary/30"
              onClick={(ev) => {
                ev.stopPropagation();
                setEditDep(dep);
                setAddDependentEmp(emp);
              }}
            >
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/5 hover:border-destructive/30"
              onClick={(ev) => {
                ev.stopPropagation();
                setDeleteDep(dep);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ];

    return (
      <div className="p-4 bg-muted/20 border-l-2 border-primary/40">
        <h4 className="text-sm font-semibold mb-3">Family Members ({emp.dependents.length})</h4>
        <DataTable
          columns={dependentColumns}
          data={emp.dependents}
          rowKey={dep => dep.id}
        />
      </div>
    );
  };

  // Avatar colour cycling
  const AVATAR_COLORS = [
    'from-blue-500 to-blue-700',
    'from-violet-500 to-purple-700',
    'from-emerald-500 to-teal-600',
    'from-rose-500 to-pink-700',
    'from-amber-400 to-orange-600',
    'from-indigo-500 to-violet-700',
    'from-teal-500 to-emerald-600',
    'from-cyan-500 to-blue-600',
  ];
  const avatarGrad = (name: string) =>
    AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

  const toggleLinkSelect = (id: string) => {
    if (!linkSelectedIds.has(id)) {
      const candidate = apiMembers.find(e => e.id === id);
      if (linkPlanId && candidate && candidate.corporatePlanId !== linkPlanId) {
        showToast('Members of different plans cannot be linked together. Select members of the same plan.', 'error');
        return;
      }
    }
    setLinkSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    setLinkSelectedMembers(prev => {
      const next = new Map(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        const member = apiMembers.find(e => e.id === id);
        if (member) next.set(id, member);
      }
      return next;
    });
  };

  const exitLinkMode = () => {
    setLinkMode(false);
    setLinkSelectedIds(new Set());
    setLinkSelectedMembers(new Map());
  };

  const handleCancelLinkMode = () => {
    if (linkSelectedIds.size > 0) {
      setShowExitLinkConfirm(true);
    } else {
      exitLinkMode();
    }
  };

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    ...(linkMode ? [{
      key: 'select', header: '',
      render: (e: CorporateEmployee) => {
        const isCancelled = e.status === 'CANCELLED';
        return (
          <input
            type="checkbox"
            className="w-4 h-4 rounded accent-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
            checked={linkSelectedIds.has(e.id)}
            disabled={isCancelled}
            title={isCancelled ? 'This membership is cancelled and cannot be linked' : undefined}
            onClick={(ev: React.MouseEvent) => ev.stopPropagation()}
            onChange={() => toggleLinkSelect(e.id)}
          />
        );
      },
    }] : []),
    {
      key: 'member', header: 'Member',
      render: (e: CorporateEmployee) => (
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(e.name)} flex items-center justify-center text-white font-black text-sm flex-shrink-0 shadow-sm`}>
            {e.name[0]?.toUpperCase()}
          </div>
          <div>
            <div className="font-bold text-foreground text-sm">{e.name}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <Phone className="w-3 h-3 opacity-60" /> {formatPhoneWithCountryCode(e.phone, (e as any).country_code || (e as unknown).countryCode)}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'plan', header: 'Plan',
      render: (e: CorporateEmployee) => {
        const plan = plans.find(p => p.id === e.corporatePlanId);
        if (plan) return <PlanBadge name={plan.name} code={plan.code} color={plan.color} />;
        if (e.corporatePlanName) return <span className="text-sm font-semibold">{e.corporatePlanName}</span>;
        return <span className="text-xs text-muted-foreground/60 italic">No plan</span>;
      },
    },
    {
      key: 'type', header: 'Type',
      render: (e: CorporateEmployee) => {
        const plan = plans.find(p => p.id === e.corporatePlanId);
        const isInd = plan?.planCategory === 'individual' || e.companyName === 'Individual';
        return (
          <span className={`inline-flex items-center gap-1 text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wide border ${
            isInd
              ? 'bg-teal-50 text-teal-700 border-teal-200'
              : 'bg-blue-50 text-blue-700 border-blue-200'
          }`}>
            {isInd ? <User className="w-2.5 h-2.5" /> : <Building2 className="w-2.5 h-2.5" />}
            {isInd ? 'INDIVIDUAL' : 'COMPANY'}
          </span>
        );
      },
    },
    {
      key: 'family', header: 'Family',
      render: (e: any) => {
        const count = e.dependents?.length ?? 0;
        const limit = e.familyCoverageLimit ?? 0;
        return count > 0 || limit > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/8 border border-primary/20 px-2.5 py-1 rounded-full">
            <Users className="w-3 h-3" /> {count + 1}/{limit}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground/50 italic">Self</span>
        );
      },
    },
    {
      key: 'status', header: 'Status',
      render: (e: CorporateEmployee) => {
        const isExpired = e.status === 'EXPIRED';
        const isCancelled = e.status === 'CANCELLED';
        const isLocked = isExpired || isCancelled;
        return (
          <Button
            onClick={async (ev) => {
              ev.stopPropagation();
              if (isLocked) return;
              setStatusToggleEmp(e);
            }}
            className={`inline-flex items-center justify-center min-w-[90px] gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border h-auto uppercase tracking-wide transition-all ${
              isCancelled
                ? 'bg-violet-50 text-violet-700 border-violet-200 cursor-not-allowed'
                : isExpired
                  ? 'bg-rose-50 text-rose-600 border-rose-200 cursor-not-allowed'
                  : e.isActive
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
            }`}
            disabled={isLocked || (updateStatusMutation as any).isPending}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${
              isCancelled ? 'bg-violet-500' : isExpired ? 'bg-rose-500' : e.isActive ? 'bg-emerald-500' : 'bg-muted-foreground/40'
            }`} />
            {isCancelled ? 'Cancelled' : isExpired ? 'Expired' : e.isActive ? 'Active' : 'Inactive'}
          </Button>
        );
      },
    },
    {
      key: 'actions', header: 'ACTION', align: 'right' as const,
      render: (e: CorporateEmployee) => (
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={ev => ev.stopPropagation()}>
                <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setViewMemberEmp(e); }}>
              <Eye className="w-4 h-4 mr-2 text-primary" /> View
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setEditEmp(e); setShowForm(true); }}>
                <Edit2 className="w-4 h-4 mr-2 text-primary" /> Edit Member
              </DropdownMenuItem>
              {/* Change Plan disabled for now.
              <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setChangePlanEmp(e); }}>
                <ArrowRightLeft className="w-4 h-4 mr-2" /> Change Plan
              </DropdownMenuItem> */}
              {/* Resend Invoice disabled for now.
              <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); handleResendInvoice(e); }}>
                <Send className="w-4 h-4 mr-2 text-violet-600" /> Resend Invoice
              </DropdownMenuItem> */}
              {/*
                WhatsApp History (local modal) is commented out in favor of the global 
                WhatsApp logs/notification history which supports advanced filtering and templates.
              */}
              {/* <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setWhatsappHistoryEmp(e); }}>
                <MessageCircle className="w-4 h-4 mr-2 text-emerald-600" /> WhatsApp History
              </DropdownMenuItem> */}
              <DropdownMenuItem onSelect={ev => {
                ev.stopPropagation();
                setWhatsappPhone(e.phone);
                setWhatsappPatientName(e.name);
                setActiveModal("whatsappHistory");
              }}>
                <MessageCircle className="w-4 h-4 mr-2 text-emerald-600" /> WhatsApp Logs
              </DropdownMenuItem>
              {isRenewable(e.expiryDate, e.status) && (
                <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setRenewEmp(e); }}>
                  <RefreshCw className="w-4 h-4 mr-2 text-emerald-600" /> Renew
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setBenefitUsageEmp(e); }}>
                <Activity className="w-4 h-4 mr-2 text-blue-600" /> Uses benefits
              </DropdownMenuItem>
              {/* <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setAddDependentEmp(e); }}>
                <UserPlus className="w-4 h-4 mr-2" /> Add Family Member
              </DropdownMenuItem> */}
              {e.status === 'CANCELLED' ? (
                <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setRecordRefundEmp(e); }}>
                  <Wallet className="w-4 h-4 mr-2 text-emerald-600" /> Record Refund
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setCancelMembershipEmp(e); }} className="text-destructive">
                  <Ban className="w-4 h-4 mr-2" /> Cancel Membership
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={ev => { ev.stopPropagation(); setDeleteEmp(e); }} className="text-destructive">
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {tab === 'list' ? (
        <>
          {/* Controls Container */}
          <div className="flex flex-col gap-2 p-3 bg-slate-50/50 rounded-2xl border border-border/50 w-full">
            {/* Row 1: Search + Action Buttons */}
            <div className="flex items-center gap-2 w-full">
              {/* Search Input */}
              <div className="flex-1 min-w-0">
                <SearchInput
                  value={search}
                  onChange={val => { setSearch(val); setPage(1); }}
                  placeholder="Search by name, phone…"
                  className="w-full"
                />
              </div>
              {/* Action Buttons — always visible */}
              <div className="flex items-center gap-2 shrink-0">
                {linkMode ? (
                  <Button onClick={handleCancelLinkMode} variant="outline" className="gap-1.5 rounded-xl h-10 border-border/60 hover:bg-slate-50">
                    <X className="w-4 h-4" /> Cancel
                  </Button>
                ) : (
                  <>
                    <Button onClick={() => setLinkMode(true)} variant="outline" className="gap-1.5 rounded-xl h-10 border-border/60 hover:bg-slate-50 hidden sm:flex">
                      <Link2 className="w-4 h-4" /> Link as Family
                    </Button>
                    <Button onClick={() => setLinkMode(true)} variant="outline" size="icon" className="rounded-xl h-10 w-10 border-border/60 hover:bg-slate-50 flex sm:hidden">
                      <Link2 className="w-4 h-4" />
                    </Button>
                    <Button onClick={() => setTab('import')} variant="outline" className="gap-1.5 rounded-xl h-10 border-border/60 hover:bg-slate-50 hidden sm:flex">
                      <Upload className="w-4 h-4" /> Import
                    </Button>
                    <Button onClick={() => setTab('import')} variant="outline" size="icon" className="rounded-xl h-10 w-10 border-border/60 hover:bg-slate-50 flex sm:hidden">
                      <Upload className="w-4 h-4" />
                    </Button>
                    <Button onClick={() => { setEditEmp(null); setShowForm(true); }} className="gap-1.5 rounded-xl shadow-md shadow-primary/15 bg-primary text-white hover:bg-primary/90 h-10 px-3 hidden sm:flex">
                      <Plus className="w-4 h-4" /> Add Member
                    </Button>
                    <Button onClick={() => { setEditEmp(null); setShowForm(true); }} size="icon" className="rounded-xl shadow-md shadow-primary/15 bg-primary text-white hover:bg-primary/90 h-10 w-10 flex sm:hidden">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {linkMode && (
              <div className="flex items-center justify-between gap-2 px-1">
                <p className="text-xs text-muted-foreground">
                  Select 2 or more members to link as a family ({linkSelectedIds.size} selected)
                  {linkPlanId && linkFirstSelected?.corporatePlanName
                    ? ` — showing only ${linkFirstSelected.corporatePlanName} members (different plans cannot be linked)`
                    : ''}
                </p>
                <Button
                  onClick={() => {
                    const planIds = new Set(Array.from(linkSelectedMembers.values()).map(m => m.corporatePlanId));
                    if (planIds.size > 1) {
                      showToast('Members of different plans cannot be linked together.', 'error');
                      return;
                    }
                    setShowLinkModal(true);
                  }}
                  disabled={linkSelectedIds.size < 2}
                  size="sm"
                  className="gap-1.5 rounded-xl bg-primary text-white hover:bg-primary/90"
                >
                  <Link2 className="w-3.5 h-3.5" /> Link {linkSelectedIds.size > 0 ? `${linkSelectedIds.size} ` : ''}Members
                </Button>
              </div>
            )}

            {/* Row 2: Filter Tabs + Plan Select */}
            <div className="flex items-center gap-2 w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Filter Tabs - Desktop only */}
              <div className="hidden sm:block shrink-0">
                <FilterTabs
                  tabs={planTypeTabs}
                  active={planTypeFilter}
                  onChange={handlePlanTypeChange}
                />
              </div>

              {/* Plan Type Select - Mobile only */}
              <div className="block sm:hidden shrink-0 w-[140px]">
                <Select
                  value={planTypeFilter}
                  onValueChange={handlePlanTypeChange}
                >
                  <SelectTrigger className="w-full h-10 rounded-xl text-xs bg-white border-border/60 hover:bg-slate-50">
                    <SelectValue placeholder="Filter Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {planTypeTabs.map(tab => (
                      <SelectItem key={tab.key} value={tab.key} className="text-xs">
                        {tab.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Plan Select */}
              <div className="shrink-0 w-[160px] min-w-[140px]">
                <Select
                  value={selectedPlanFilter}
                  onValueChange={val => { setSelectedPlanFilter(val); setPage(1); }}
                >
                  <SelectTrigger className="w-full h-10 rounded-xl text-xs bg-white border-border/60 hover:bg-slate-50">
                    <SelectValue placeholder="Filter by Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs font-bold text-primary">All Plans</SelectItem>
                    {availablePlanOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Select */}
              <div className="shrink-0 w-[140px] min-w-[120px]">
                <Select
                  value={statusFilter}
                  onValueChange={val => { setStatusFilter(val); setPage(1); }}
                >
                  <SelectTrigger className="w-full h-10 rounded-xl text-xs bg-white border-border/60 hover:bg-slate-50">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs font-bold text-primary">All Status</SelectItem>
                    <SelectItem value="ACTIVE" className="text-xs">Active</SelectItem>
                    <SelectItem value="EXPIRED" className="text-xs">Expired</SelectItem>
                    <SelectItem value="CANCELLED" className="text-xs">Cancelled</SelectItem>
                    <SelectItem value="INACTIVE" className="text-xs">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {employeesLoading ? (
            <Loading type="spinner" text="Loading members…" className="py-28 bg-muted/20 rounded-2xl border border-dashed border-border" />
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <DataTable
                  columns={columns}
                  data={displayMembers}
                  rowKey={e => e.id}
                  emptyIcon={<Users className="w-10 h-10 text-muted-foreground/40" />}
                  emptyTitle="No members found"
                  emptySubtitle="Use Add Member to add your first member"
                  onRowClick={handleRowClick}
                  expandedRowIds={expandedRowIds}
                  renderExpandedRow={renderExpandedRow}
                  footer={
                    totalItems > 0 ? (
                      <Pagination
                        page={page}
                        totalPages={totalPages}
                        totalItems={totalItems}
                        perPage={limit}
                        onPageChange={setPage}
                        onPerPageChange={handlePerPageChange}
                      />
                    ) : undefined
                  }
                />
              </div>

              {/* Mobile/Tablet Card View */}
              <div className="block lg:hidden space-y-4">
                {apiMembers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center bg-muted/20 rounded-2xl border border-dashed border-border">
                    <Users className="w-10 h-10 text-muted-foreground/40 mb-3" />
                    <p className="font-bold text-foreground text-sm">No members found</p>
                    <p className="text-muted-foreground text-xs mt-1">Use Add Member to add your first member</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {displayMembers.map((e) => (
                        <MemberCard
                           key={e.id}
                           employee={e}
                           plans={plans}
                           isExpanded={viewDependentsEmpId === e.id}
                           onToggleExpand={() => setViewDependentsEmpId(e.id)}
                           onEdit={() => { setEditEmp(e); setShowForm(true); }}
                           onChangePlan={() => setChangePlanEmp(e)}
                           onDelete={() => setDeleteEmp(e)}
                           onCancelMembership={() => setCancelMembershipEmp(e)}
                           onRecordRefund={() => setRecordRefundEmp(e)}
                           onResendInvoice={() => handleResendInvoice(e)}
                           onWhatsAppHistory={() => {
                             setWhatsappPhone(e.phone);
                             setWhatsappPatientName(e.name);
                             setActiveModal("whatsappHistory");
                           }}
                           onToggleStatus={async () => {
                             if (e.status === 'EXPIRED') return;
                             setStatusToggleEmp(e);
                           }}
                           isStatusPending={updateStatusMutation.isPending}
                           onEditDependent={(dep) => {
                             setEditDep(dep);
                             setAddDependentEmp(e);
                           }}
                           onDeleteDependent={(dep) => {
                             setDeleteDep(dep);
                           }}
                           onBenefitUsage={() => setBenefitUsageEmp(e)}
                        />
                      ))}
                    </div>

                    {/* Mobile/Tablet Pagination */}
                    {(totalPages > 1 || limit) && (
                      <div className="py-4 px-4 border border-border/50 bg-card rounded-2xl shadow-sm mt-4">
                        <Pagination
                          page={page}
                          totalPages={totalPages}
                          totalItems={totalItems}
                          perPage={limit}
                          onPageChange={setPage}
                          onPerPageChange={handlePerPageChange}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <EmployeeImportTab
          plans={plans}
          activePlans={plans}
          setTab={t => { setTab(t); }}
          onBulkSave={emps => { onBulkSave(emps); setTab('list'); }}
        />
      )}

      <EmployeeFormModal
        showForm={showForm}
        setShowForm={setShowForm}
        editEmp={editEmp}
        activePlans={plans}
        onSave={emp => { onSave(emp); setTab('list'); }}
        refetch={refetch}
      />

      <ChangePlanModal
        changePlanEmp={changePlanEmp}
        setChangePlanEmp={setChangePlanEmp}
        activePlans={plans}
        refetch={refetch}
      />

      {addDependentEmp && !showForm && (
        <EmployeeDependentFormModal
          showForm={!!addDependentEmp}
          setShowForm={val => { if (!val) { setAddDependentEmp(null); setEditDep(null); } }}
          employee={addDependentEmp}
          editDep={editDep}
          onSave={() => { setAddDependentEmp(null); setEditDep(null); refetch(); }}
        />
      )}

      {deleteDep && (
        <ConfirmModal
          title="Remove Family Member"
          message={`Remove ${deleteDep.name} from the family list?`}
          confirmLabel="Remove"
          variant="danger"
          onConfirm={handleDeleteDependent}
          onCancel={() => setDeleteDep(null)}
        />
      )}

      {statusToggleEmp && (
        <ConfirmModal
          title="Update Status"
          message={`Are you sure you want to ${statusToggleEmp.isActive ? 'deactivate' : 'activate'} ${statusToggleEmp.name}?`}
          confirmLabel={statusToggleEmp.isActive ? 'Deactivate' : 'Activate'}
          onConfirm={async () => {
            try {
              await updateStatusMutation.mutateAsync({ id: statusToggleEmp.id, status: statusToggleEmp.isActive ? 'INACTIVE' : 'ACTIVE' });
              refetch();
              setStatusToggleEmp(null);
            } catch { /* ignore */ }
          }}
          onCancel={() => setStatusToggleEmp(null)}
        />
      )}

      {statusToggleDep && (
        <ConfirmModal
          title="Update Status"
          message={`Are you sure you want to ${statusToggleDep.status === 'ACTIVE' || (statusToggleDep.status === undefined && statusToggleDep.isActive !== false) ? 'deactivate' : 'activate'} ${statusToggleDep.name}?`}
          confirmLabel={statusToggleDep.status === 'ACTIVE' || (statusToggleDep.status === undefined && statusToggleDep.isActive !== false) ? 'Deactivate' : 'Activate'}
          onConfirm={async () => {
            try {
              const isDepActive = statusToggleDep.status === 'ACTIVE' || (statusToggleDep.status === undefined && statusToggleDep.isActive !== false);
              await updateStatusMutation.mutateAsync({ id: statusToggleDep.id, status: isDepActive ? 'INACTIVE' : 'ACTIVE' });
              refetch();
              setStatusToggleDep(null);
            } catch { /* ignore */ }
          }}
          onCancel={() => setStatusToggleDep(null)}
        />
      )}

      {selectedEmp && (
        <Modal
          title={`Family Members - ${selectedEmp.name}`}
          subtitle={`${selectedEmp.dependents?.length || 0} enrolled dependents`}
          onClose={() => setViewDependentsEmpId(null)}
          size="md"
        >
          <div className="space-y-3">
            {(!selectedEmp.dependents || selectedEmp.dependents.length === 0) ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No family members enrolled.</p>
            ) : (
              selectedEmp.dependents.map((dep: any) => {
                const isDepActive = dep.status === 'ACTIVE' || (dep.status === undefined && dep.isActive !== false);
                const isDepExpired = dep.status === 'EXPIRED';
                const isDepCancelled = dep.status === 'CANCELLED';
                const isDepLocked = isDepExpired || isDepCancelled;

                return (
                  <div
                    key={dep.id}
                    className="p-3.5 bg-white rounded-2xl border border-border/60 space-y-2.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="font-bold text-sm text-foreground truncate block">{dep.name}</span>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="inline-block text-[10px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-full uppercase tracking-wide">
                            {dep.relationship_type || dep.relationship}
                          </span>
                          {(() => {
                            const depPlan = plans.find(p => p.id === dep.corporatePlanId);
                            if (depPlan) return <PlanBadge name={depPlan.name} code={depPlan.code} color={depPlan.color} />;
                            if (dep.corporatePlanName) return <span className="text-[10px] font-semibold text-muted-foreground">{dep.corporatePlanName}</span>;
                            return null;
                          })()}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button
                          onClick={async (ev) => {
                            ev.stopPropagation();
                            if (isDepLocked) return;
                            setStatusToggleDep(dep);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold border h-auto uppercase tracking-wide transition-all ${
                            isDepCancelled
                              ? 'bg-violet-50 text-violet-700 border-violet-200 cursor-not-allowed'
                              : isDepExpired
                                ? 'bg-rose-50 text-rose-600 border-rose-200 cursor-not-allowed'
                                : isDepActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
                          }`}
                          disabled={isDepLocked || updateStatusMutation.isPending}
                        >
                          <span className={`w-1 h-1 rounded-full ${
                            isDepCancelled ? 'bg-violet-500' : isDepExpired ? 'bg-rose-500' : isDepActive ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                          }`} />
                          <span>{isDepCancelled ? 'Cancelled' : isDepExpired ? 'Expired' : isDepActive ? 'Active' : 'Inactive'}</span>
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-slate-100/50 pt-2.5">
                      <span className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 opacity-60" />
                        <span>{dep.phone ? formatPhoneWithCountryCode(dep.phone, dep.country_code || dep.countryCode) : '—'}</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg hover:text-primary hover:border-primary/30"
                          title="View"
                          onClick={() => setViewMemberEmp(dep)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        {isDepRenewable(dep) && (
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 rounded-lg hover:text-emerald-600 hover:border-emerald-300"
                            title="Renew"
                            onClick={() => setRenewEmp(dep)}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg hover:text-blue-600 hover:border-blue-300"
                          title="Uses benefits"
                          onClick={() => {
                            setBenefitUsageEmp({ ...dep, parentPhone: selectedEmp.phone });
                          }}
                        >
                          <Activity className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg hover:text-primary"
                          onClick={() => {
                            setEditDep(dep);
                            setAddDependentEmp(selectedEmp);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/5 hover:border-destructive/30"
                          onClick={() => {
                            setDeleteDep(dep);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Modal>
      )}

      {deleteEmp && (
        <ConfirmModal
          title="Remove Member"
          message={`Remove ${deleteEmp.name} from the membership list? Their patient record will remain but the plan association will be cleared.`}
          confirmLabel="Remove"
          variant="danger"
          isLoading={deleteEmployeeMutation.isPending}
          onConfirm={handleDelete}
          onCancel={() => setDeleteEmp(null)}
        />
      )}

      <WhatsAppHistoryModal
        isOpen={!!whatsappHistoryEmp}
        onClose={() => setWhatsappHistoryEmp(null)}
        employee={whatsappHistoryEmp}
      />

      {viewMemberEmp && (
        <MemberDetailsModal employee={viewMemberEmp} onClose={() => setViewMemberEmp(null)} />
      )}

      {renewEmp && (
        <RenewMemberModal employee={renewEmp} onClose={() => setRenewEmp(null)} />
      )}

      {benefitUsageEmp && (
        <BenefitUsageModal
          isOpen={!!benefitUsageEmp}
          onClose={() => setBenefitUsageEmp(null)}
          employee={benefitUsageEmp}
        />
      )}

      {cancelMembershipEmp && (
        <CancelMembershipModal
          employee={cancelMembershipEmp}
          onClose={() => setCancelMembershipEmp(null)}
        />
      )}

      {recordRefundEmp && (
        <RecordRefundModal
          employee={recordRefundEmp}
          onClose={() => setRecordRefundEmp(null)}
        />
      )}

      {showLinkModal && (
        <LinkFamilyModal
          members={Array.from(linkSelectedMembers.values())}
          onClose={() => setShowLinkModal(false)}
          onLinked={() => {
            setShowLinkModal(false);
            exitLinkMode();
            refetch();
          }}
        />
      )}

      {showExitLinkConfirm && (
        <ConfirmModal
          title="Discard Selection?"
          message={`You have ${linkSelectedIds.size} member${linkSelectedIds.size > 1 ? 's' : ''} selected for linking. Leaving now will discard this selection.`}
          confirmLabel="Discard"
          variant="danger"
          onConfirm={() => {
            setShowExitLinkConfirm(false);
            exitLinkMode();
          }}
          onCancel={() => setShowExitLinkConfirm(false)}
        />
      )}
    </div>
  );
}
