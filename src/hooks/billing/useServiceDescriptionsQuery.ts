import { useApiQuery } from "../useApiQuery";

export interface ServiceDescriptionListParams {
  page?: number;
  limit?: number;
  search?: string;
  filters?: Record<string, unknown>;
}

export function useServiceDescriptionsQuery(params: ServiceDescriptionListParams = {}, options?: unknown) {
  const body: Record<string, unknown> = {
    page: params.page ?? 1,
    limit: params.limit ?? 100,
  };

  if (params.search !== undefined && params.search !== "") {
    body.search = params.search;
  }

  if (params.filters && Object.keys(params.filters).length > 0) {
    body.filters = params.filters;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["billingDescriptions", body],
    endpoint: "/billingDescription/list",
    method: "post",
    data: body,
    options: {
      staleTime: 5 * 60 * 1000,
      ...options,
    },
  });
}
