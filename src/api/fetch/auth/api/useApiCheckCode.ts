import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { CheckCodeResponseType } from "../types/CheckCodeResponseType";
import { AxiosError } from "axios";

export const useApiCheckCode = () => {
  return useAppMutation<
    { email: string; code: string },
    CheckCodeResponseType,
    AxiosError<ApiBaseResponseType<null>>
  >("public", "/auth/email/verify", "post");
};
