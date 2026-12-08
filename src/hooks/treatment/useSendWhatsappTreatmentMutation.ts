import { useApiMutation } from "../useApiMutation";
import { AuthStorage } from "../../auth/authStorage";

export interface SendWhatsappTreatmentVariables {
  id: string;
}

export function useSendWhatsappTreatmentMutation() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, SendWhatsappTreatmentVariables>({
    getEndpoint: (variables) => `/treatment/${variables.id}/send-whatsapp`,
    method: "post",
    headers: () => {
      const tenantId = AuthStorage.getUser()?.tenant_id || "";
      return {
        "x-tenant-id": tenantId,
      };
    },
  });
}
