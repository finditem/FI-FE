import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { useAgreeStore } from "@finditem/core/store";
import { useRouter } from "@/i18n/navigation";
import { isValidCallbackUrl } from "@finditem/core/utils";

export interface KakaoTermType {
  privacyPolicyAgreed?: boolean;
  termsOfServiceAgreed?: boolean;
  contentPolicyAgreed?: boolean;
  marketingConsent?: boolean;
}

export const usePatchKakaoTerms = () => {
  const router = useRouter();
  const { setAgreed } = useAgreeStore();

  return useAppMutation<KakaoTermType, ApiBaseResponseType<undefined>, undefined>(
    "auth",
    "/users/me/terms",
    "patch",
    {
      onSuccess: () => {
        setAgreed();

        const isTemporaryPassword = sessionStorage.getItem("isTemporaryPassword") === "true";
        sessionStorage.removeItem("isTemporaryPassword");

        if (isTemporaryPassword) {
          router.replace("/change-password?reason=temporary-password");
          return;
        }

        const rawCallback = sessionStorage.getItem("callbackUrl");
        sessionStorage.removeItem("callbackUrl");
        router.replace(isValidCallbackUrl(rawCallback) ? rawCallback : "/");
        router.refresh();
      },
    }
  );
};
