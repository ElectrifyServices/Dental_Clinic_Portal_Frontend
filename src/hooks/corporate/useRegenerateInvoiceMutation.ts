import { useApiMutation } from "../useApiMutation";

export interface RegenerateInvoiceVariables {
  memberId: string;
  plan_id: string;
}

export function useRegenerateInvoiceMutation() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, RegenerateInvoiceVariables>({
    getEndpoint: (variables) => `/invoice/regenerate/${variables.memberId}`,
    method: "post",
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    transformRequest: ({ memberId: _memberId, ...rest }) => rest,
  });
}
