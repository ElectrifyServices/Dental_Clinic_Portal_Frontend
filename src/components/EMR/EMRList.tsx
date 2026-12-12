import { useState } from 'react';
import { Plus, Eye, FileText } from 'lucide-react';
import { PageHeader, SearchInput, DataTable, Button, Pagination, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';

interface EMRRecord {
  id: string;
  patientId: string;
  patientName: string;
  latestRecordTitle?: string;
  totalRecords?: number;
  lastDoctorName?: string;
  lastVisitDate?: string;
  date: string;
  type: string;
  title: string;
  content: string;
  attachments?: string[];
  doctorId?: string;
  doctorName: string;
  timeline?: unknown[];
}

interface EMRListProps {
  records: EMRRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  typeFilter: string;
  onTypeFilterChange: (val: string) => void;
  onAddRecord: () => void;
  onViewRecord: (record: EMRRecord) => void;
  onExportRecord: (record: EMRRecord) => void;
  page?: number;
  onPageChange?: (page: number) => void;
  limit?: number;
  onLimitChange?: (limit: number) => void;
  totalPages?: number;
  totalItems?: number;
}

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'CONSULTATION', label: 'Consultation' },
  { key: 'PRESCRIPTION', label: 'Prescription' },
  { key: 'LAB_REPORT', label: 'Lab Report' },
  { key: 'X_RAY', label: 'X-Ray' },
  { key: 'TREATMENT_NOTE', label: 'Treatment Note' },
  { key: 'BILLING_RECORD', label: 'Billing Record' },
  { key: 'APPOINTMENT_VISIT', label: 'Appointment Visit' }
];

export function EMRList({
  records,
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  onAddRecord,
  onViewRecord,
  // onExportRecord is not used while the download button is hidden
  page,
  onPageChange,
  limit,
  onLimitChange,
  totalPages,
  totalItems,
}: EMRListProps) {
  const columns = [
    {
      key: 'patient',
      header: 'Patient',
      render: (r: EMRRecord) => (
        <div className="font-semibold text-foreground">{r.patientName || '-'}</div>
      )
    },
    {
      key: 'latestRecord',
      header: 'Latest Record',
      render: (r: EMRRecord) => (
        <span className="text-muted-foreground font-medium">{r.latestRecordTitle || '-'}</span>
      )
    },
    {
      key: 'totalRecords',
      header: 'Total Records',
      render: (r: EMRRecord) => (
        <span className="text-muted-foreground font-medium">{r.totalRecords ?? '-'}</span>
      )
    },
    // {
    //   key: 'lastDoctor',
    //   header: 'Last Doctor',
    //   render: (r: EMRRecord) => (
    //     <span className="text-muted-foreground font-medium">{r.lastDoctorName || '-'}</span>
    //   )
    // },
    {
      key: 'lastVisit',
      header: 'Last Visit',
      render: (r: EMRRecord) => (
        <span className="text-muted-foreground whitespace-nowrap font-medium">
          {r.lastVisitDate || '-'}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center' as const,
      render: (r: EMRRecord) => (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => onViewRecord(r)} title="View Record">
            <Eye className="w-4 h-4 text-primary" />
          </Button>
          {/* Download button is hidden for now. To bring it back, restore the Download icon import and onExportRecord, then uncomment:
          <Button variant="outline" size="icon-sm" onClick={() => onExportRecord(r)} title="Download Medical History PDF">
            <Download className="w-4 h-4 text-muted-foreground hover:text-primary" />
          </Button>
          */}
        </div>
      )
    }
  ];

  const totalRecordsCount = records.reduce((sum, r) => sum + (r.totalRecords || 1), 0);

  const [localCurrentPage, setLocalCurrentPage] = useState(1);
  const itemsPerPage = limit ?? 10;
  
  const currentPage = page !== undefined ? page : localCurrentPage;
  const setCurrentPage = onPageChange || setLocalCurrentPage;

  const displayTotalPages = totalPages !== undefined ? totalPages : Math.ceil(records.length / itemsPerPage);
  const displayTotalItems = totalItems !== undefined ? totalItems : records.length;

  const paginatedRecords = (page !== undefined && limit !== undefined)
    ? records
    : records.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-3">
      <PageHeader
        title="Medical Records"
        subtitle={`${totalRecordsCount} records across all patients`}
        action={
          <Button onClick={onAddRecord} className="gap-2">
            <Plus className="w-4 h-4" /> Add Record
          </Button>
        }
      />

      <div className="flex flex-col md:flex-row gap-4 items-center bg-card p-4 rounded-2xl border border-border shadow-sm">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="Search by patient, title or content…"
          className="w-full md:flex-1"
        />
        <div className="w-full md:w-[240px] shrink-0">
          <Select value={typeFilter} onValueChange={onTypeFilterChange}>
            <SelectTrigger className="w-full h-11 bg-card border-border rounded-xl font-medium">
              <SelectValue placeholder="Filter by Type" />
            </SelectTrigger>
            <SelectContent>
              {TYPE_FILTERS.map((f) => (
                <SelectItem key={f.key} value={f.key} className="font-medium">
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={paginatedRecords}
        rowKey={(r) => r.id}
        emptyIcon={<FileText className="w-12 h-12 text-muted-foreground/40" />}
        emptyTitle="No records found"
        emptySubtitle="Add a new EMR record to get started."
        footer={
          (displayTotalPages > 1 || onLimitChange !== undefined) ? (
            <div className="py-4 px-6 border-t border-border/50 bg-muted/20">
              <Pagination
                page={currentPage}
                totalPages={displayTotalPages}
                totalItems={displayTotalItems}
                perPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onPerPageChange={onLimitChange}
              />
            </div>
          ) : undefined
        }
      />
    </div>
  );
}

