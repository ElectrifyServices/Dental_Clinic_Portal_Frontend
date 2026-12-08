/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Plus, Zap, CreditCard } from 'lucide-react';
import { CorporatePlan, PlanCategory } from '../../types';
import { Button, Loading, SearchInput, FilterTabs, Pagination, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui';
import { useDeleteCorporatePlanMutation } from '../../hooks/corporate/useDeleteCorporatePlanMutation';
import { useUpdateCorporatePlanStatusMutation } from '../../hooks/corporate/useUpdateCorporatePlanStatusMutation';
import { useModal } from '../../contexts/ModalContext';
import { useFormConfig } from '../../hooks/useFormConfig';
import { CorporatePlanCard } from './Plan/CorporatePlanCard';
import { CorporatePlanFormModal } from './Plan/CorporatePlanFormModal';

interface Props {
  plans: CorporatePlan[];
  onSave: (plan: CorporatePlan) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  search?: string;
  onSearchChange?: (val: string) => void;
  filter?: 'all' | 'active' | 'inactive';
  onFilterChange?: (val: 'all' | 'active' | 'inactive') => void;
  category?: 'all' | string;
  onCategoryChange?: (val: 'all' | string) => void;
  isLoading?: boolean;
  onGoToRegister?: () => void;
}

export function CorporatePlanManagement({
  plans, onSave, onDelete, onToggle,
  search: propSearch, onSearchChange: propOnSearchChange,
  filter: propFilter, onFilterChange: propOnFilterChange,
  category: propCategory, onCategoryChange: propOnCategoryChange,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  isLoading, onGoToRegister,
}: Props) {
  const { showToast, confirmDelete, showConfirm } = useModal();
  const deletePlanMutation = useDeleteCorporatePlanMutation();
  const updateStatusMutation = useUpdateCorporatePlanStatusMutation();
  const cfg = useFormConfig('corporate');
  const BENEFIT_LABELS: Record<string, string> = Object.fromEntries(
    ((cfg as any).benefitTypes ?? []).map((b: any) => [b.value, b.label])
  );

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CorporatePlan | null>(null);
  const [localSearch, setLocalSearch] = useState('');
  const [localFilter, setLocalFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [localCategoryFilter, setLocalCategoryFilter] = useState<'all' | PlanCategory>('all');

  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

  const search = propSearch !== undefined ? propSearch : localSearch;
  const setSearch = propOnSearchChange || setLocalSearch;
  const filter = propFilter !== undefined ? propFilter : localFilter;
  const setFilter = propOnFilterChange || setLocalFilter;
  const categoryFilter = propCategory !== undefined ? (propCategory as 'all' | PlanCategory) : localCategoryFilter;
  const setCategoryFilter = propOnCategoryChange || setLocalCategoryFilter;

  const filtered = plans.filter(p => {
    const matchCat =
      categoryFilter === 'all' ? true :
        categoryFilter === 'corporate' ? (!p.planCategory || p.planCategory === 'corporate') :
          p.planCategory === 'individual';
    const matchStatus =
      filter === 'all' ? true :
        filter === 'active' ? p.isActive : !p.isActive;
    const matchSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      p.code?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchSearch;
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handlePerPageChange = (newLimit: number) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);
  };

  const handleDelete = (id: string) => {
    const plan = plans.find((p) => p.id === id);

    if (plan && plan.currentMembers > 0) {
      showConfirm(
        'Cannot Delete Plan',
        `"${plan.name}" has ${plan.currentMembers} member${plan.currentMembers === 1 ? '' : 's'} currently enrolled. Remove or transfer ${plan.currentMembers === 1 ? 'that member' : 'those members'} to another plan before deleting it.`,
        () => {},
        'Got it',
        'primary',
      );
      return;
    }

    confirmDelete('Delete Plan', 'This plan will be permanently removed. Members on this plan will be affected.', async () => {
      try {
        await deletePlanMutation.mutateAsync({ id });
        onDelete(id);
        showToast('Plan deleted');
      } catch (err: any) {
        // Backend guard (defense in depth): a member may have been enrolled
        // between the list load and this click.
        showToast(err?.response?.data?.responseStatusList?.statusList?.[0]?.statusDesc || err?.response?.data?.message || err?.message || 'Failed to delete plan', 'error');
      }
    });
  };

  const handleToggle = (plan: CorporatePlan) => {
    showConfirm(
      'Update Status',
      `Are you sure you want to ${plan.isActive ? 'deactivate' : 'activate'} this plan?`,
      async () => {
        // eslint-disable-next-line no-useless-catch
        try {
          await updateStatusMutation.mutateAsync({ id: plan.id, status: plan.isActive ? 'INACTIVE' : 'ACTIVE' });
          onToggle(plan.id);
          showToast(`Plan ${plan.isActive ? 'deactivated' : 'activated'}`);
        } catch (err: any) {
          throw err;
        }
      }
    );
  };

  const openNew = () => { setEditing(null); setShowForm(true); };
  const openEdit = (p: CorporatePlan) => { setEditing(p); setShowForm(true); };

  const CATEGORY_TABS = [
    { value: 'all', label: 'All Plans' },
    { value: 'corporate', label: 'COMPANY' },
    { value: 'individual', label: 'INDIVIDUAL' },
  ] as { value: 'all' | PlanCategory; label: string }[];

  const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ] as { value: 'all' | 'active' | 'inactive'; label: string }[];

  return (
    <div className="space-y-5">

      {/* ── Filter bar ───────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 p-3 bg-slate-50/50 rounded-2xl border border-border/50 w-full">
        {/* Search Input */}
        <div className="flex-1 min-w-0">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search plans or company…"
            className="w-full"
          />
        </div>

        {/* Filter Tabs / Select Container */}
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
          {/* Category Filter - Desktop */}
          <div className="hidden sm:block">
            <FilterTabs
              tabs={CATEGORY_TABS}
              active={categoryFilter}
              onChange={(val) => setCategoryFilter(val as any)}
            />
          </div>
          {/* Category Filter - Mobile */}
          <div className="block sm:hidden w-[130px] shrink-0">
            <Select
              value={categoryFilter}
              onValueChange={(val) => setCategoryFilter(val as any)}
            >
              <SelectTrigger className="w-full h-10 rounded-xl text-xs bg-white border-border/60 hover:bg-slate-50">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_TABS.map(tab => (
                  <SelectItem key={tab.value} value={tab.value} className="text-xs">
                    {tab.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter - Desktop */}
          <div className="hidden sm:block">
            <FilterTabs
              tabs={STATUS_TABS}
              active={filter}
              onChange={(val) => setFilter(val as any)}
            />
          </div>
          {/* Status Filter - Mobile */}
          <div className="block sm:hidden w-[110px] shrink-0">
            <Select
              value={filter}
              onValueChange={(val) => setFilter(val as any)}
            >
              <SelectTrigger className="w-full h-10 rounded-xl text-xs bg-white border-border/60 hover:bg-slate-50">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_TABS.map(tab => (
                  <SelectItem key={tab.value} value={tab.value} className="text-xs">
                    {tab.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action Button */}
        <div className="shrink-0">
          <Button onClick={openNew} className="gap-2 h-10 w-full lg:w-auto rounded-xl shadow-md shadow-primary/15 bg-primary text-white hover:bg-primary/90 transition-all px-4 justify-center">
            <Plus className="w-4 h-4" />
            New Plan
          </Button>
        </div>
      </div>

      {/* ── Results count ────────────────────────────────────────────────── */}
      {!isLoading && plans.length > 0 && (
        <p className="text-xs text-muted-foreground font-medium">
          Showing <span className="font-bold text-foreground">{filtered.length}</span> of {plans.length} plans
          {search && <> matching "<span className="text-primary">{search}</span>"</>}
        </p>
      )}

      {/* ── Plan grid ────────────────────────────────────────────────────── */}
      {isLoading ? (
        <Loading type="spinner" text="Loading membership plans…" className="py-28 bg-muted/20 rounded-2xl border border-dashed border-border" />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-28 gap-5 bg-muted/20 rounded-2xl border-2 border-dashed border-border/60">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
            <CreditCard className="w-8 h-8 text-muted-foreground/30" />
          </div>
          <div className="text-center">
            <p className="font-bold text-foreground text-sm">
              {search ? 'No plans match your search' : 'No membership plans yet'}
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              {search ? 'Try a different search term' : 'Create your first plan to start enrolling members'}
            </p>
          </div>
          {!search && (
            <Button onClick={openNew} className="gap-2">
              <Plus className="w-4 h-4" /> Create First Plan
            </Button>
          )}
        </div>
      ) : (
        <div className="columns-1 md:columns-2 xl:columns-3 gap-5 [column-fill:_balance]">
          {paginatedData.map((plan, index) => (
            <div key={`${plan.id}-${index}`} className="break-inside-avoid mb-5">
              <CorporatePlanCard
                plan={plan}
                BENEFIT_LABELS={BENEFIT_LABELS}
                isUpdatingStatus={updateStatusMutation.isPending}
                onEdit={openEdit}
                onDelete={handleDelete}
                onToggle={() => handleToggle(plan)}
                expanded={expandedPlanId === plan.id}
                onToggleExpand={() => setExpandedPlanId(expandedPlanId === plan.id ? null : plan.id)}
              />
            </div>
          ))}
        </div>
      )}

      {!isLoading && filtered.length > 0 && (
        <div className="py-4 px-6 border border-border/50 bg-card rounded-2xl shadow-sm mt-6">
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            perPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onPerPageChange={handlePerPageChange}
          />
        </div>
      )}

      <CorporatePlanFormModal
        showForm={showForm}
        setShowForm={setShowForm}
        editing={editing}
        onSave={onSave}
      />
    </div>
  );
}
