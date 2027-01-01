import {
  useAppMutation,
  type ApiBaseResponseType,
  type AppMutationOptions,
} from "@finditem/core/api";
import { useAgreeStore } from "@finditem/core/store";

export interface KakaoTermType {
  privacyPolicyAgreed?: boolean;
  termsOfServiceAgreed?: boolean;
  contentPolicyAgreed?: boolean;
  marketingConsent?: boolean;
}

/**
 * 소셜 가입자의 약관 동의를 저장하고 동의 상태를 갱신한다.
 *
 * @param options - 성공하거나 실패했을 때 실행할 콜백. 성공 콜백은 동의 상태를 갱신한 뒤 실행한다.
 *
 * @example
 * ```ts
 * const { mutate: patchTerms } = usePatchKakaoTerms({ onSuccess: moveAfterLogin });
 *
 * patchTerms({ privacyPolicyAgreed: true, termsOfServiceAgreed: true });
 * ```
 */
export const usePatchKakaoTerms = (
  options?: AppMutationOptions<KakaoTermType, ApiBaseResponseType<undefined>, undefined>
) => {
  const { setAgreed } = useAgreeStore();

  return useAppMutation<KakaoTermType, ApiBaseResponseType<undefined>, undefined>(
    "auth",
    "/users/me/terms",
    "patch",
    {
      ...options,
      onSuccess: (...args) => {
        setAgreed();
        return options?.onSuccess?.(...args);
      },
    }
  );
};
