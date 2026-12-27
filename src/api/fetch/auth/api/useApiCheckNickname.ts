import { useAppQuery, ApiBaseResponseType } from "@finditem/core/api";
import { AxiosError } from "axios";

export const useApiCheckNickname = (nickname: string) => {
  return useAppQuery<ApiBaseResponseType<null>, AxiosError<ApiBaseResponseType<null>>>(
    "public",
    ["/auth/check-nickname", nickname],
    `/auth/check-nickname?nickname=${nickname}`,
    {
      enabled: !!nickname,
      retry: false,
    }
  );
};
