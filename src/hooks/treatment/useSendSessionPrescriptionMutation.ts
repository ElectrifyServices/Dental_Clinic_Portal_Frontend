import { useApiMutation } from "../useApiMutation";
import { AuthStorage } from "../../auth/authStorage";

export interface SendSessionPrescriptionVariables {
  id: string;
  sessionId: string;
}

export function useSendSessionPrescriptionMutation() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, SendSessionPrescriptionVariables>({
    getEndpoint: (variables) => `/treatment/${variables.id}/sessions/${variables.sessionId}/send-prescription`,
    method: "post",
    headers: () => {
      const tenantId = AuthStorage.getUser()?.tenant_id || "";
      return {
        "x-tenant-id": tenantId,
      };
    },
  });
}
