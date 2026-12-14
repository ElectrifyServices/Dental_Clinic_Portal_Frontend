import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";
import { TreatmentPlanResponse } from "./useCreateTreatmentPlanMutation";
import { AuthStorage } from "../../auth/authStorage";

const getAuthHeaders = () => {
  const user = AuthStorage.getUser();
  return user?.id ? { "x-staff-id": user.id } : {};
};

export interface UpdateMembershipDiscountVariables {
  id: string;
  waived: boolean;
  reason?: string;
  custom_percent?: number;
}

export function useUpdateMembershipDiscountMutation() {
  const queryClient = useQueryClient();

  return useApiMutation<TreatmentPlanResponse, UpdateMembershipDiscountVariables>({
    getEndpoint: (variables) => `/treatment/${variables.id}/membership-discount`,
    method: "patch",
    headers: getAuthHeaders,
    transformRequest: ({ waived, reason, custom_percent }) => ({ waived, reason, custom_percent }),
    options: {
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({ queryKey: ["treatmentPlans"] });
        queryClient.invalidateQueries({ queryKey: ["patientTreatmentPlans"] });
        queryClient.invalidateQueries({ queryKey: ["treatmentPlan", variables.id] });
        queryClient.invalidateQueries({ queryKey: ["treatmentPlanStats"] });
        queryClient.invalidateQueries({ queryKey: ["unbilledItems"] });
      },
    },
  });
}
