import { expect, test, type Page } from "@playwright/test";
import {
  MOCK_AUTH_EXPIRED_RESPONSE,
  MOCK_AUTH_LOGIN_FORM,
  MOCK_AUTH_OAUTH_STATE,
  MOCK_AUTH_REFRESH_RESPONSE,
  MOCK_AUTH_SIGN_UP_REQUEST,
  MOCK_AUTH_SIGN_UP_RESPONSE,
  MOCK_AUTH_SOCIAL_REQUEST,
  MOCK_AUTH_SOCIAL_RESPONSE,
  MOCK_AUTH_SOCIAL_USER,
  MOCK_AUTH_TEMPORARY_LOGIN_RESPONSE,
  MOCK_AUTH_USER,
} from "@/mock/data/auth.data";
import { MOCK_MARKER, MOCK_RECENT_FOUND_EMPTY } from "@/mock/data/main.data";
import { addRefreshCookie, setupUnreadNotificationMocks } from "./utils/auth";

const CODE = "123456";
const { email: EMAIL, password: PASSWORD } = MOCK_AUTH_LOGIN_FORM;
const NICKNAME = MOCK_AUTH_SIGN_UP_REQUEST.nickname;

const ok = (result: unknown = null) => ({
  isSuccess: true,
  code: "COMMON200",
  message: "OK",
  result,
});
const fail = (status: number, code?: string) => ({
  status,
  json: { isSuccess: false, code, message: "실패", result: null },
});

type Reply = { status?: number; json: unknown };

/** 인증 API의 응답을 정하고 요청을 기록합니다. 로그인 상태는 `loggedIn`으로 바꿉니다. */
const setupAuth = async (page: Page, replies: Record<string, Reply>, loggedIn = false) => {
  const requests: { method: string; path: string; search: string; body: unknown }[] = [];
  const session = { loggedIn, user: MOCK_AUTH_USER };

  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
  await setupUnreadNotificationMocks(page);
  await page.route("**/api/main/posts/marker**", (route) => route.fulfill({ json: MOCK_MARKER }));
  await page.route("**/api/main/posts/recent-found**", (route) =>
    route.fulfill({ json: MOCK_RECENT_FOUND_EMPTY })
  );
  await page.route("**/api/users/me/temperature", (route) => route.abort());
  await page.route("**/api/users/me", (route) =>
    session.loggedIn
      ? route.fulfill({ json: session.user })
      : route.fulfill({ status: 401, json: MOCK_AUTH_EXPIRED_RESPONSE })
  );
  await page.route("**/api/auth/**", (route) => {
    const request = route.request();
    const { pathname, search } = new URL(request.url());
    const path = pathname.replace("/api/auth/", "");
    if (path === "refresh") {
      return session.loggedIn
        ? route.fulfill({ json: MOCK_AUTH_REFRESH_RESPONSE })
        : route.fulfill({ status: 401, json: MOCK_AUTH_EXPIRED_RESPONSE });
    }
    requests.push({ method: request.method(), path, search, body: request.postDataJSON() });
    return replies[path] ? route.fulfill(replies[path]) : route.abort();
  });

  return {
    session,
    replies,
    of: (path: string) => requests.filter((request) => request.path === path),
  };
};

const toast = (page: Page, message: string) => page.getByText(message, { exact: true }).first();

test.describe("이메일 로그인", () => {
  const login = async (page: Page) => {
    await page.goto("/login/email");
    await page.getByPlaceholder("이메일을 입력해주세요.").fill(EMAIL);
    await page.getByPlaceholder("비밀번호를 입력해주세요.").fill(PASSWORD);
    await page.getByRole("button", { name: "로그인", exact: true }).click();
  };

  test("비밀번호가 틀리면 안내가 보이고 로그인 화면에 남는다", async ({ page }) => {
    const server = await setupAuth(page, { login: fail(401, "AUTH401-INVALID_CREDENTIALS") });
    await login(page);

    await expect(toast(page, "아이디 또는 비밀번호가 일치하지 않아요")).toBeVisible();
    await expect(page).toHaveURL(/\/login\/email$/);
    expect(server.of("login")).toEqual([
      { method: "POST", path: "login", search: "", body: { email: EMAIL, password: PASSWORD } },
    ]);
  });

  test("임시 비밀번호로 로그인하면 비밀번호 변경으로 이동한다", async ({
    page,
    context,
    baseURL,
  }) => {
    const server = await setupAuth(page, { login: { json: MOCK_AUTH_TEMPORARY_LOGIN_RESPONSE } });
    await page.goto("/login/email");
    server.session.loggedIn = true;
    await addRefreshCookie(context, baseURL);
    await page.getByPlaceholder("이메일을 입력해주세요.").fill(EMAIL);
    await page.getByPlaceholder("비밀번호를 입력해주세요.").fill(PASSWORD);
    await page.getByRole("button", { name: "로그인", exact: true }).click();

    await expect(page).toHaveURL(/\/change-password\?reason=temporary-password$/);
  });
});

test.describe("소셜 로그인 콜백", () => {
  const openCallback = async (page: Page, provider: string) => {
    await page.goto("/login");
    await page.evaluate(
      (state) => sessionStorage.setItem("oauthState", state),
      MOCK_AUTH_OAUTH_STATE
    );
    const params = new URLSearchParams({
      code: MOCK_AUTH_SOCIAL_REQUEST.code,
      state: MOCK_AUTH_OAUTH_STATE,
    });
    await page.goto(`/auth/${provider}/callback?${params}`);
  };

  for (const [provider, code, message] of [
    ["kakao", "AUTH400-KAKAO_CODE_INVALID", "카카오 인증코드가 유효하지 않거나 이미 사용되었어요"],
    ["kakao", "AUTH500-KAKAO_USERINFO_FAILED", "카카오 사용자 정보 조회에 실패했어요"],
    ["kakao", "AUTH409-EMAIL_RECENTLY_DELETED", "탈퇴한 사용자에요"],
    ["kakao", "UNKNOWN", "잠시 후 다시 시도해 주세요"],
    ["apple", "AUTH400-APPLE_CODE_INVALID", "애플 인증코드가 유효하지 않거나 이미 사용되었어요"],
    ["apple", "AUTH401-APPLE_ID_TOKEN_INVALID", "애플 인증 정보를 확인할 수 없어요"],
    ["apple", "AUTH400-KAKAO_CODE_INVALID", "잠시 후 다시 시도해 주세요"],
  ] as const) {
    test(`${provider} 로그인이 ${code}로 실패하면 안내하고 로그인 화면으로 돌아간다`, async ({
      page,
    }) => {
      const server = await setupAuth(page, {
        [provider]: fail(Number(code.match(/\d{3}/)?.[0] ?? 500), code),
      });
      await openCallback(page, provider);

      await expect(toast(page, message)).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
      expect(server.of(provider)).toHaveLength(1);
      expect(server.of(provider)[0]).toMatchObject({
        method: "POST",
        body: { code: MOCK_AUTH_SOCIAL_REQUEST.code },
      });
    });
  }

  test("약관에 동의하지 않은 계정이면 약관 동의 화면이 보인다", async ({
    page,
    context,
    baseURL,
  }) => {
    const server = await setupAuth(page, {
      kakao: {
        json: {
          ...MOCK_AUTH_SOCIAL_RESPONSE,
          result: { ...MOCK_AUTH_SOCIAL_RESPONSE.result, termsAgreed: false },
        },
      },
    });
    server.session.user = MOCK_AUTH_SOCIAL_USER;
    await page.goto("/login");
    server.session.loggedIn = true;
    await addRefreshCookie(context, baseURL);
    await openCallback(page, "kakao");

    await expect(page.getByText("전체 약관 동의")).toBeVisible();
  });
});

test.describe("회원가입", () => {
  const replies = (): Record<string, Reply> => ({
    "email/send-code": { json: ok() },
    "email/verify": { json: ok({ verified: true }) },
    "check-nickname": { json: ok() },
    signup: { json: MOCK_AUTH_SIGN_UP_RESPONSE },
  });

  /** 가입 화면의 버튼들은 300ms 연타 방지를 함께 쓰므로, 앞 버튼을 누르고 그만큼 지난 뒤에 누릅니다. */
  const clickNext = async (page: Page, name: string) => {
    await page.waitForTimeout(350);
    await page.getByRole("button", { name }).click();
  };

  const sendCode = async (page: Page) => {
    await page.goto("/sign-up?step=1");
    await page.getByPlaceholder("이메일을 입력해 주세요.").fill(EMAIL);
    await page.getByRole("button", { name: "인증번호 발송" }).click();
  };

  const verifyCode = async (page: Page) => {
    await page.getByPlaceholder("인증번호를 입력해 주세요.").fill(CODE);
    await clickNext(page, "인증번호 확인");
  };

  const checkNickname = async (page: Page) => {
    await page.getByPlaceholder("닉네임을 입력해 주세요.").fill(NICKNAME);
    await clickNext(page, "중복 확인");
  };

  const submit = async (page: Page) => {
    await sendCode(page);
    await expect(toast(page, "인증번호가 발송되었어요")).toBeVisible();
    await verifyCode(page);
    await expect(toast(page, "인증되었습니다.")).toBeVisible();
    await page.getByPlaceholder("비밀번호을 입력해 주세요.").fill(PASSWORD);
    await page.getByPlaceholder("비밀번호 한번 더 입력해 주세요.").fill(PASSWORD);
    await checkNickname(page);
    await expect(toast(page, "사용할 수 있는 닉네임이에요.")).toBeVisible();
    await page.getByRole("button", { name: "다음 버튼" }).click();
    await page.getByText("전체 약관 동의").click();
    await page.getByRole("button", { name: "가입 완료" }).click();
  };

  test("인증과 약관 동의를 마치면 가입하고 메인으로 이동한다", async ({ page }) => {
    const server = await setupAuth(page, replies());
    await submit(page);

    await expect(toast(page, "회원가입이 완료되었어요.")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(server.of("email/send-code").map(({ body }) => body)).toEqual([{ email: EMAIL }]);
    expect(server.of("email/verify").map(({ body }) => body)).toEqual([
      { email: EMAIL, code: CODE },
    ]);
    expect(server.of("check-nickname").map(({ method, search }) => [method, search])).toEqual([
      ["GET", `?nickname=${encodeURIComponent(NICKNAME)}`],
    ]);
    expect(server.of("signup").map(({ body }) => body)).toEqual([
      { ...MOCK_AUTH_SIGN_UP_REQUEST, marketingConsent: true },
    ]);
  });

  test("가입에 실패하면 안내가 보이고 약관 화면에 남는다", async ({ page }) => {
    await setupAuth(page, { ...replies(), signup: fail(409, "AUTH409-EMAIL_RECENTLY_DELETED") });
    await submit(page);

    await expect(toast(page, "최근 탈퇴한 이메일이에요. 7일 후 재가입 해주세요")).toBeVisible();
    await expect(page).toHaveURL(/\/sign-up\?step=2$/);
  });

  test("이미 가입된 이메일이면 안내가 보인다", async ({ page }) => {
    await setupAuth(page, {
      ...replies(),
      "email/send-code": fail(409, "AUTH409-EMAIL_DUPLICATED"),
    });
    await sendCode(page);

    await expect(toast(page, "이미 존재하는 이메일이에요")).toBeVisible();
    await expect(page.getByPlaceholder("인증번호를 입력해 주세요.")).toBeDisabled();
  });

  test("인증번호가 틀리면 안내가 보인다", async ({ page }) => {
    await setupAuth(page, {
      ...replies(),
      "email/verify": fail(400, "AUTH400-EMAIL_VERIFY_FAILED"),
    });
    await sendCode(page);
    await verifyCode(page);

    await expect(toast(page, "인증번호가 만료되었거나 일치하지 않아요")).toBeVisible();
  });

  test("이미 쓰는 닉네임이면 한 번만 확인하고 안내가 보인다", async ({ page }) => {
    const server = await setupAuth(page, {
      ...replies(),
      "check-nickname": fail(409, "NICKNAME_DUPLICATE"),
    });
    await page.goto("/sign-up?step=1");
    await checkNickname(page);

    await expect(toast(page, "이미 사용중인 닉네임이에요")).toBeVisible();
    await expect(page.getByText("이미 사용 중인 닉네임이에요.")).toBeVisible();
    expect(server.of("check-nickname")).toHaveLength(1);
  });
});

test.describe("비밀번호 찾기", () => {
  const request = async (page: Page) => {
    await page.goto("/find-pw");
    await page.getByPlaceholder("아이디를 입력해 주세요.").fill(EMAIL);
    await page.getByRole("button", { name: "비밀번호 찾기" }).click();
  };

  test("가입된 이메일이면 임시 비밀번호 발송 안내가 보인다", async ({ page }) => {
    const server = await setupAuth(page, { "reset/request": { json: ok() } });
    await request(page);

    await expect(page.getByText("임시 비밀번호를 발송했습니다.")).toBeVisible();
    expect(server.of("reset/request").map(({ method, body }) => [method, body])).toEqual([
      ["POST", { email: EMAIL }],
    ]);
  });

  for (const [code, message] of [
    ["USER404-NOT_FOUND", "등록되지 않은 이메일이에요"],
    [undefined, "예상치 못한 에러가 발생했어요"],
  ] as const) {
    test(`실패하면 안내가 보인다 (${code ?? "코드 없음"})`, async ({ page }) => {
      await setupAuth(page, { "reset/request": fail(404, code) });
      await request(page);

      await expect(toast(page, message)).toBeVisible();
      await expect(page.getByPlaceholder("아이디를 입력해 주세요.")).toBeVisible();
    });
  }
});

test.describe("로그아웃", () => {
  const logout = async (page: Page) => {
    await page.goto("/mypage");
    await page.getByRole("button", { name: "로그아웃" }).click();
  };

  test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

  for (const [title, reply] of [
    ["로그아웃하면", { json: ok() }],
    ["이미 만료된 세션이어도", fail(401, "AUTH401-INVALID_REFRESH")],
  ] as const) {
    test(`${title} 안내가 보이고 메인으로 이동한다`, async ({ page }) => {
      const server = await setupAuth(page, { logout: reply }, true);
      await logout(page);

      await expect(toast(page, "로그아웃 되었어요.")).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      expect(server.of("logout").length).toBeGreaterThan(0);
    });
  }

  test("실패하면 안내가 보이고 마이페이지에 남는다", async ({ page }) => {
    await setupAuth(page, { logout: fail(500, "COMMON500") }, true);
    await logout(page);

    await expect(toast(page, "로그아웃에 실패했어요. 다시 시도해주세요.")).toBeVisible();
    await expect(page).toHaveURL(/\/mypage$/);
  });
});
