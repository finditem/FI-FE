import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { AxiosError } from "axios";

interface ApiPostVerifyPasswordType {
  currentPassword: string;
}

export const usePostVerifyPassword = () => {
  return useAppMutation<
    ApiPostVerifyPasswordType,
    ApiBaseResponseType<string>,
    AxiosError<ApiBaseResponseType<null>>
  >("auth", "/users/me/password/verify", "post");
};
