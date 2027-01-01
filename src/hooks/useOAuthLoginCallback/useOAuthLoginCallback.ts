import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import type { AxiosError } from "axios";
import { reloadWithLocale, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { ApiBaseResponseType } from "@finditem/core/api";
import { useAgreeStore } from "@finditem/core/store";
import { useToast } from "@/context/ToastContext";
import { usePatchKakaoTerms } from "@/api/fetch/user";
import { isValidCallbackUrl, verifyOAuthState } from "@finditem/core/utils";
import { trackSignUp } from "@/utils/analytics/analytics";

type OAuthProvider = "kakao" | "apple";
type OAuthLoginError = AxiosError<ApiBaseResponseType<null>>;

interface OAuthLoginResponse {
  result: {
    termsAgreed: boolean;
    isTemporaryPassword: boolean;
  };
}

interface UseOAuthLoginCallbackParams<TResponse extends OAuthLoginResponse> {
  provider: OAuthProvider;
  loginMutate: (
    payload: { code: string; environment: string },
    options: { onSuccess: (res: TResponse) => void; onError: (error: OAuthLoginError) => void }
  ) => void;
}

const useOAuthLoginCallback = <TResponse extends OAuthLoginResponse>({
  provider,
  loginMutate,
}: UseOAuthLoginCallbackParams<TResponse>) => {
  const { termsAgreed, isLoggedIn, login } = useAgreeStore();

  const t = useTranslations("useApiSocialLogin");
  const { addToast } = useToast();
  const router = useRouter();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const termName = searchParams.get("termName") ?? "";

  const callbackPath = `/auth/${provider}/callback`;

  const [step, setStep] = useState<"Term" | "Loading" | "NoAction">(() => {
    if (code) return "Loading";
    if (isLoggedIn && !termsAgreed) return "Term";
    return "NoAction";
  });

  const isRequesting = useRef(false);

  /** 로그인과 약관 동의를 모두 마친 사용자를 비밀번호 변경이나 보던 화면으로 보낸다. */
  const moveAfterLogin = (isTemporaryPassword: boolean) => {
    if (isTemporaryPassword) {
      router.replace("/change-password?reason=temporary-password");
      return;
    }

    const rawCallback = sessionStorage.getItem("callbackUrl");
    sessionStorage.removeItem("callbackUrl");
    router.replace(isValidCallbackUrl(rawCallback) ? rawCallback : "/");
    router.refresh();
  };

  const { mutate: patchTermsMutate, isPending: isPatchTermsPending } = usePatchKakaoTerms({
    onSuccess: () => {
      const isTemporaryPassword = sessionStorage.getItem("isTemporaryPassword") === "true";
      sessionStorage.removeItem("isTemporaryPassword");
      moveAfterLogin(isTemporaryPassword);
    },
  });

  const appEnv =
    process.env.NEXT_PUBLIC_APP_ENV || (process.env.NODE_ENV === "production" ? "prod" : "dev");

  const handleLoginError = (error: OAuthLoginError) => {
    const errorMessages: Record<OAuthProvider, Record<string, string>> = {
      kakao: {
        "AUTH400-KAKAO_CODE_INVALID": t("kakaoCodeInvalid"),
        "AUTH500-KAKAO_USERINFO_FAILED": t("kakaoUserInfoFailed"),
        "AUTH409-EMAIL_RECENTLY_DELETED": t("kakaoRecentlyDeleted"),
      },
      apple: {
        "AUTH400-APPLE_CODE_INVALID": t("appleCodeInvalid"),
        "AUTH401-APPLE_ID_TOKEN_INVALID": t("appleTokenInvalid"),
      },
    };
    const errorCode = error.response?.data.code;
    addToast((errorCode && errorMessages[provider][errorCode]) || t("retry"), "warning");
    router.replace("/login");
  };

  useEffect(() => {
    if (!code || step === "Term") return;
    if (isRequesting.current) return;

    // 콜백 주소에는 로케일이 없어 항상 기본 언어로 열린다. 로그인 요청 전에 로그인을 시작한 언어로 옮겨,
    // 약관 동의와 이후 이동이 그 언어로 이어지게 한다. code는 한 번만 쓸 수 있으므로 옮긴 뒤에 사용한다.
    const oauthLocale = sessionStorage.getItem("oauthLocale");
    if (oauthLocale !== locale && hasLocale(routing.locales, oauthLocale)) {
      isRequesting.current = true;
      reloadWithLocale(callbackPath, oauthLocale, searchParams.toString());
      return;
    }
    sessionStorage.removeItem("oauthLocale");

    isRequesting.current = true;

    if (!verifyOAuthState(state)) {
      setStep("NoAction");
      return;
    }

    if (code) {
      loginMutate(
        { code, environment: appEnv },
        {
          onSuccess: (res) => {
            const { termsAgreed, isTemporaryPassword } = res.result;
            login(termsAgreed);

            if (termsAgreed) {
              moveAfterLogin(isTemporaryPassword);
            } else {
              if (isTemporaryPassword) {
                sessionStorage.setItem("isTemporaryPassword", "true");
              }
              setStep("Term");
            }
          },
          onError: handleLoginError,
        }
      );
    }

    if (isLoggedIn && !termsAgreed) {
      setStep("Term");
    }
  }, [code, state, loginMutate, router, appEnv, login, step, locale, callbackPath, searchParams]);

  const methods = useForm();
  const { setValue } = methods;

  const handleTermsSubmit = () => {
    const values = methods.getValues();
    const payload = {
      privacyPolicyAgreed: values.privacyPolicyAgreed,
      termsOfServiceAgreed: values.termsOfServiceAgreed,
      contentPolicyAgreed: values.contentPolicyAgreed,
      marketingConsent: values.marketingConsent,
    };
    // 약관 동의 화면은 신규 가입자에게만 열리므로 동의가 끝난 시점을 소셜 가입 완료로 본다.
    patchTermsMutate(payload, { onSuccess: () => trackSignUp(provider) });
  };

  return {
    router,
    step,
    termName,
    methods,
    setValue,
    handleTermsSubmit,
    isPatchTermsPending,
    callbackPath,
  };
};

export default useOAuthLoginCallback;
