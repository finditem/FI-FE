import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { ApiSignUpType } from "@/api/fetch/auth/types/ApiSingUpType";
import { SignUpResponseType } from "../types/SignUpResponseType";
import { AxiosError } from "axios";

export const useApiSignUp = () => {
  return useAppMutation<ApiSignUpType, SignUpResponseType, AxiosError<ApiBaseResponseType<null>>>(
    "public",
    "auth/signup",
    "post"
  );
};
