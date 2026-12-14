import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { AxiosError } from "axios";

interface ApiEmailLoginType {
  email: string;
  password: string;
}

interface EmailLoginResponseType extends ApiBaseResponseType<{
  userId: string;
  temporaryPassword: boolean;
}> {}

export const useApiEmailLogin = () => {
  return useAppMutation<
    ApiEmailLoginType,
    EmailLoginResponseType,
    AxiosError<ApiBaseResponseType<null>>
  >("auth", "auth/login", "post");
};
