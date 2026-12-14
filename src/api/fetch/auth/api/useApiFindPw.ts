import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { ApiFindPwType } from "../types/ApiFindPwType";
import { AxiosError } from "axios";

export const useApiFindPw = () => {
  return useAppMutation<
    ApiFindPwType,
    ApiBaseResponseType<null>,
    AxiosError<ApiBaseResponseType<null>>
  >("public", "/auth/reset/request", "post");
};
