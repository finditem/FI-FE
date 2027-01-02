import { act, renderHook } from "@testing-library/react";
import { trackSignUp } from "@/utils/analytics/analytics";
import useOAuthLoginCallback from "./useOAuthLoginCallback";

const mockReloadWithLocale = jest.fn();
const mockLoginMutate = jest.fn();
const mockPatchTermsMutate = jest.fn();

jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ addToast: jest.fn() }),
}));

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("code=kakao-code&state=oauth-state"),
}));

jest.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), refresh: jest.fn() }),
  reloadWithLocale: (...args: unknown[]) => mockReloadWithLocale(...args),
}));

jest.mock("@finditem/core/store", () => ({
  ...jest.requireActual("@finditem/core/store"),
  useAgreeStore: () => ({ termsAgreed: false, isLoggedIn: false, login: jest.fn() }),
}));

jest.mock("@finditem/core/api", () => ({
  ...jest.requireActual("@finditem/core/api"),
  usePatchKakaoTerms: () => ({ mutate: mockPatchTermsMutate, isPending: false }),
}));

jest.mock("@finditem/core/utils", () => ({
  ...jest.requireActual("@finditem/core/utils"),
  verifyOAuthState: () => true,
}));

jest.mock("@/utils/analytics/analytics", () => ({
  trackSignUp: jest.fn(),
}));

const renderCallback = (provider: "kakao" | "apple" = "kakao") =>
  renderHook(() => useOAuthLoginCallback({ provider, loginMutate: mockLoginMutate }));

describe("useOAuthLoginCallback 로그인 언어 복원", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  it("영어에서 로그인을 시작했으면 로그인 요청 전에 영어 콜백 주소로 옮긴다", () => {
    sessionStorage.setItem("oauthLocale", "en");

    renderCallback();

    expect(mockReloadWithLocale).toHaveBeenCalledWith(
      "/auth/kakao/callback",
      "en",
      "code=kakao-code&state=oauth-state"
    );
    expect(mockLoginMutate).not.toHaveBeenCalled();
  });

  it("현재 언어에서 로그인을 시작했으면 옮기지 않고 로그인 요청을 보낸다", () => {
    sessionStorage.setItem("oauthLocale", "ko");

    renderCallback();

    expect(mockReloadWithLocale).not.toHaveBeenCalled();
    expect(mockLoginMutate).toHaveBeenCalledWith(
      expect.objectContaining({ code: "kakao-code" }),
      expect.any(Object)
    );
    expect(sessionStorage.getItem("oauthLocale")).toBeNull();
  });

  it("저장된 언어가 없으면 옮기지 않고 로그인 요청을 보낸다", () => {
    renderCallback();

    expect(mockReloadWithLocale).not.toHaveBeenCalled();
    expect(mockLoginMutate).toHaveBeenCalledTimes(1);
  });
});

describe("useOAuthLoginCallback sign_up 이벤트", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  it.each(["kakao", "apple"] as const)(
    "%s 신규 가입자가 약관 동의에 성공하면 해당 방식으로 보낸다",
    (provider) => {
      mockPatchTermsMutate.mockImplementationOnce((_payload, options) => options?.onSuccess?.());

      const { result } = renderCallback(provider);
      act(() => {
        result.current.handleTermsSubmit();
      });

      expect(trackSignUp).toHaveBeenCalledWith(provider);
    }
  );

  it("약관 동의 요청이 끝나기 전에는 보내지 않는다", () => {
    mockPatchTermsMutate.mockImplementationOnce(() => {});

    const { result } = renderCallback();
    act(() => {
      result.current.handleTermsSubmit();
    });

    expect(mockPatchTermsMutate).toHaveBeenCalledTimes(1);
    expect(trackSignUp).not.toHaveBeenCalled();
  });

  it("약관 동의 요청이 실패하면 보내지 않는다", () => {
    mockPatchTermsMutate.mockImplementationOnce((_payload, options) =>
      options?.onError?.(new Error("terms failed"))
    );

    const { result } = renderCallback();
    act(() => {
      result.current.handleTermsSubmit();
    });

    expect(mockPatchTermsMutate).toHaveBeenCalledTimes(1);
    expect(trackSignUp).not.toHaveBeenCalled();
  });

  it.each([
    ["기존 가입자", true],
    ["약관 동의 전 신규 가입자", false],
  ])("%s의 로그인이 성공해도 보내지 않는다", (_label, termsAgreed) => {
    mockLoginMutate.mockImplementationOnce((_payload, options) =>
      options.onSuccess({ result: { termsAgreed, isTemporaryPassword: false } })
    );

    renderCallback();

    expect(mockLoginMutate).toHaveBeenCalledTimes(1);
    expect(trackSignUp).not.toHaveBeenCalled();
  });
});
