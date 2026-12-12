/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Users, UserCheck, UserPlus, CreditCard } from 'lucide-react';
import { useSidebar } from "../../../contexts/SidebarContext";

interface Patient {
  id: string;
  status: string;
  outstandingBalance: number;
}

interface PatientStatsProps {
  patients: Patient[];
}

import { MetricCard } from '@/components/ui';
import { usePatientTotalQuery } from '@/hooks/patients/usePatientTotalQuery';
import { usePatientActiveQuery } from '@/hooks/patients/usePatientActiveQuery';
import { usePatientNewQuery } from '@/hooks/patients/usePatientNewQuery';
import { usePatientOutstandingQuery } from '@/hooks/patients/usePatientOutstandingQuery';

export const PatientStats: React.FC<PatientStatsProps> = ({ patients }) => {
  const { collapsed } = useSidebar();
  const { data: totalData } = usePatientTotalQuery();
  const { data: activeData } = usePatientActiveQuery();
  const { data: newData } = usePatientNewQuery();
  const { data: outstandingData } = usePatientOutstandingQuery();

  const parseData = (d: any) => {
    if (!d) return undefined;
    return d.total_pending ?? d.count ?? d.total ?? d.amount ?? d.data?.total_pending ?? d.data?.count ?? d.data?.total ?? d.data?.amount;
  };

  const formatCompact = (val: number) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return `₹${val.toLocaleString()}`;
  };

  const totalPatients = parseData(totalData) ?? patients.length;
  const activePatients = parseData(activeData) ?? patients.filter(p => p.status === 'active').length;
  const newPatients = parseData(newData) ?? patients.filter(p => p.status === 'new').length;
  const totalOutstanding = parseData(outstandingData) ?? patients.reduce((sum, p) => sum + (p.outstandingBalance || 0), 0);

  return (
    <div className={
      collapsed
        ? "grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-6"
        : "grid grid-cols-2 xl:grid-cols-4 lg:grid-cols-2 gap-3 md:gap-6 mb-6"
    }>
      <MetricCard 
        label="Total Patients"
        value={totalPatients}
        icon={<Users className="w-4.5 h-4.5 md:w-6 md:h-6" />}
        variant="gray"
      />
      <MetricCard 
        label="Active"
        value={activePatients}
        icon={<UserCheck className="w-4.5 h-4.5 md:w-6 md:h-6" />}
        variant="emerald"
      />
      <MetricCard 
        label="New Registered"
        value={newPatients}
        icon={<UserPlus className="w-4.5 h-4.5 md:w-6 md:h-6" />}
        variant="primary"
      />
      <MetricCard 
        label="Outstanding"
        value={formatCompact(totalOutstanding)}
        icon={<CreditCard className="w-4.5 h-4.5 md:w-6 md:h-6" />}
        variant="amber"
      />
    </div>
  );
};
