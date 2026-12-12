import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";

export interface RenewMemberVariables {
  id: string;
  /** Renewed period runs till the plan end date. Left out: keeps the member's current setting. */
  is_lifetime?: boolean;
  /** Also renew family members on the same plan (server default: true). */
  include_family?: boolean;
}

export function useRenewMemberMutation() {
  const queryClient = useQueryClient();
  return useApiMutation<unknown, RenewMemberVariables>({
    getEndpoint: (variables) => `/member/${variables.id}/renew`,
    method: "post",
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    transformRequest: ({ id: _id, ...rest }) => rest,
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["member"] });
        queryClient.invalidateQueries({ queryKey: ["membershipStats"] });
      },
    },
  });
}
