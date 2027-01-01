import {
  useAppMutation,
  completeLogin,
  type ApiBaseResponseType,
  type AppMutationOptions,
} from "@finditem/core/api";
import type { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 소셜 로그인 성공 후 사용자 캐시와 인증 상태의 확정을 기다린다.
 *
 * @param provider - 로그인할 소셜 제공자
 * @param options - 성공하거나 실패했을 때 실행할 콜백. 성공 콜백은 로그인 상태를 확정한 뒤 실행한다.
 *
 * @example
 * ```ts
 * const { mutate: login } = useApiSocialLogin<KakaoLoginRequest, KakaoLoginResponse>("kakao");
 *
 * login({ code, environment }, { onError: showLoginError });
 * ```
 *
 * @author suhyeon
 */
export const useApiSocialLogin = <
  TRequest extends { code: string; environment: string },
  TResponse,
>(
  provider: "kakao" | "apple",
  options?: AppMutationOptions<TRequest, TResponse, AxiosError<ApiBaseResponseType<null>>>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<TRequest, TResponse, AxiosError<ApiBaseResponseType<null>>>(
    "auth",
    `/auth/${provider}`,
    "post",
    {
      ...options,
      onSuccess: async (...args) => {
        await completeLogin(queryClient);
        return options?.onSuccess?.(...args);
      },
    }
  );
};
