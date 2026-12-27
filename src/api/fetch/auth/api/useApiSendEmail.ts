import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { AxiosError } from "axios";

export const useApiSendEmail = () => {
  return useAppMutation<
    { email: string },
    ApiBaseResponseType<null>,
    AxiosError<ApiBaseResponseType<null>>
  >("public", "/auth/email/send-code", "post");
};
