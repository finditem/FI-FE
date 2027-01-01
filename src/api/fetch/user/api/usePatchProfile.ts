import {
  USERS_ME_QUERY_KEY,
  useAppMutation,
  type ApiBaseResponseType,
  type AppMutationOptions,
  type GetUsersMeResponse,
} from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";

/**
 * 내 프로필(닉네임, 사진)을 수정하고 내 정보 캐시를 응답으로 바꾼다.
 *
 * @param options - 성공하거나 실패했을 때 실행할 콜백. 성공 콜백은 캐시를 바꾼 뒤 실행한다.
 *
 * @example
 * ```ts
 * const { mutate: patchProfile } = usePatchProfile({ onError: showProfileError });
 *
 * patchProfile(formData, { onSuccess: () => router.push("/mypage") });
 * ```
 */
export const usePatchProfile = (
  options?: AppMutationOptions<FormData, GetUsersMeResponse, AxiosError<ApiBaseResponseType<null>>>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, GetUsersMeResponse, AxiosError<ApiBaseResponseType<null>>>(
    "auth",
    "/users/me",
    "patch",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.setQueryData(USERS_ME_QUERY_KEY, args[0]);
        return options?.onSuccess?.(...args);
      },
    }
  );
};
