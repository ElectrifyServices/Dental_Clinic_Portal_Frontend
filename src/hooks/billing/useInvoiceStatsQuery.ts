import { useApiQuery } from "../useApiQuery";

export function useTotalBilledQuery() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["invoices", "stats", "total-billed"],
    endpoint: "/invoice/stats/total-billed",
    method: "get",
  });
}

export function usePendingInvoicesQuery() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["invoices", "stats", "pending-invoices"],
    endpoint: "/invoice/stats/pending-invoices",
    method: "get",
  });
}

export function usePaidInvoicesQuery() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["invoices", "stats", "paid"],
    endpoint: "/invoice/stats/paid",
    method: "get",
  });
}
