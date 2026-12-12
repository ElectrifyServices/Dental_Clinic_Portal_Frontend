import { useInvoicesQuery } from './billing/useInvoicesQuery';
import { normalizeInvoice } from './billing/useInvoiceQuery';
import { useMemo, useCallback, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useDeleteInvoiceMutation } from './billing/useDeleteInvoiceMutation';

export function useInvoiceData(params?: { search?: string; status?: string; paymentMethod?: string; startDate?: string; endDate?: string }, options?: { enabled?: boolean }) {
  const queryClient = useQueryClient();

  const isEnabled = options?.enabled !== false;

  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(10);

  // Reset page to 1 when filters or search change
  useEffect(() => {
    setPage(1);
  }, [params?.search, params?.status, params?.paymentMethod, params?.startDate, params?.endDate]);

  // Changing the page size while on a later page can request an
  // out-of-range offset (e.g. page 3 at limit 50 = records 101-150) that no
  // longer exists, returning an empty list. Reset to page 1 whenever the
  // limit changes, same as the filter/search reset above.
  const setLimit = useCallback((newLimit: number) => {
    setLimitState(newLimit);
    setPage(1);
  }, []);

  const queryParams = useMemo(() => {
    const filters: unknown = {};
    if (params?.status && params.status !== "all") {
      filters.status = [params.status.toUpperCase()];
    }
    if (params?.paymentMethod && params.paymentMethod !== "all") {
      filters.payment_methods = [params.paymentMethod.toUpperCase()];
    }
    if (params?.startDate) {
      filters.start_date = params.startDate;
    }
    if (params?.endDate) {
      filters.end_date = params.endDate;
    }
    return {
      page: page,
      limit: limit,
      search: params?.search || undefined,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
    };
  }, [params?.search, params?.status, params?.paymentMethod, params?.startDate, params?.endDate, page, limit]);

  const { data: apiInvoices, isLoading: isInvoicesLoading } = useInvoicesQuery(
    queryParams,
    { enabled: isEnabled, refetchOnMount: 'always' }
  );

  const { mutateAsync: deleteInvoice } = useDeleteInvoiceMutation();

  const handleDeleteInvoice = async (id: string) => {
    try {
      await deleteInvoice({ id });
    } catch {
      // Error handled by mutation/toast
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleUpdateInvoiceStatus = (id: string, status: string) => {
    queryClient.invalidateQueries({ queryKey: ["patients"] });
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
  };

  const refetchInvoices = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
  }, [queryClient]);

  const invoices = useMemo(() => {
    let rawList: unknown[] = [];
    if (Array.isArray(apiInvoices)) {
      rawList = apiInvoices;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).invoices)) {
      rawList = (apiInvoices as unknown).invoices;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).data?.invoices)) {
      rawList = (apiInvoices as unknown).data.invoices;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).data?.data)) {
      rawList = (apiInvoices as unknown).data.data;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).data)) {
      rawList = (apiInvoices as unknown).data;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).responseObject?.data?.invoices)) {
      rawList = (apiInvoices as unknown).responseObject.data.invoices;
    } else if (apiInvoices && Array.isArray((apiInvoices as unknown).responseObject?.data)) {
      rawList = (apiInvoices as unknown).responseObject.data;
    }

    return rawList.map((inv: unknown) => normalizeInvoice(inv)).filter(Boolean);
  }, [apiInvoices]);

  const totalItems = useMemo(() => {
    return (
      (apiInvoices as unknown)?.pagination?.total ||
      (apiInvoices as unknown)?.pagination?.total_items ||
      (apiInvoices as unknown)?.data?.pagination?.total ||
      (apiInvoices as unknown)?.data?.pagination?.total_items ||
      (apiInvoices as unknown)?.responseObject?.data?.pagination?.total ||
      (apiInvoices as unknown)?.responseObject?.data?.pagination?.total_items ||
      (apiInvoices as unknown)?.total ||
      (apiInvoices as unknown)?.total_elements ||
      (apiInvoices as unknown)?.totalElements ||
      (apiInvoices as unknown)?.count ||
      invoices.length ||
      0
    );
  }, [apiInvoices, invoices]);

  const totalPages = useMemo(() => {
    return (
      (apiInvoices as unknown)?.pagination?.totalPages ||
      (apiInvoices as unknown)?.pagination?.total_pages ||
      (apiInvoices as unknown)?.data?.pagination?.totalPages ||
      (apiInvoices as unknown)?.data?.pagination?.total_pages ||
      (apiInvoices as unknown)?.responseObject?.data?.pagination?.totalPages ||
      (apiInvoices as unknown)?.responseObject?.data?.pagination?.total_pages ||
      (apiInvoices as unknown)?.totalPages ||
      (apiInvoices as unknown)?.total_pages ||
      Math.max(1, Math.ceil(totalItems / limit))
    );
  }, [apiInvoices, totalItems, limit]);

  // Keep setInvoices as no-op stub for backward compatibility
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const setInvoices = (_updater: unknown) => {};

  return {
    invoices,
    setInvoices,
    isInvoicesLoading,
    refetchInvoices,
    handleDeleteInvoice,
    handleUpdateInvoiceStatus,
    page,
    setPage,
    limit,
    setLimit,
    totalItems,
    totalPages,
  };
}

