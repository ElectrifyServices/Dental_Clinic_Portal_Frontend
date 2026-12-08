/* eslint-disable @typescript-eslint/no-explicit-any */
import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";

export interface UpdateLabNameVariables {
  id: string;
  name: string;
}

export function useUpdateLabNameMutation() {
  const queryClient = useQueryClient();
 

  return useApiMutation<any, UpdateLabNameVariables>({
    getEndpoint: (variables) => `/labName/${variables.id}`,
    method: "put",
    transformRequest: (variables) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, ...rest } = variables;
      return rest;
    },
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["labNames"] });
      },
    },
  });
}
