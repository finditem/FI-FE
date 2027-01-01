import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  MOCK_AUTH_ADMIN,
  MOCK_AUTH_EXPIRED_RESPONSE,
  MOCK_AUTH_LOGIN_FORM,
  MOCK_AUTH_LOGIN_RESPONSE,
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

  /** 로그인 화면을 연 뒤 서버 세션을 로그인 상태로 바꾸고 로그인합니다. */
  const loginFrom = async (page: Page, context: BrowserContext, baseURL = "", query = "") => {
    const server = await setupAuth(page, { login: { json: MOCK_AUTH_LOGIN_RESPONSE } });
    await page.goto(`/login/email${query}`);
    server.session.loggedIn = true;
    await addRefreshCookie(context, baseURL || undefined);
    await page.getByPlaceholder("이메일을 입력해주세요.").fill(EMAIL);
    await page.getByPlaceholder("비밀번호를 입력해주세요.").fill(PASSWORD);
    return server;
  };
  const submitButton = (page: Page) => page.getByRole("button", { name: "로그인", exact: true });

  for (const [title, callbackUrl, destination] of [
    ["보던 화면이 있으면 그 화면으로 돌아간다", "/mypage/language", /\/mypage\/language$/],
    ["외부 주소가 들어 있으면 메인으로 이동한다", "https://evil.example", /^http:\/\/[^/]+\/$/],
  ] as const) {
    test(title, async ({ page, context, baseURL }) => {
      const query = `?callbackUrl=${encodeURIComponent(callbackUrl)}`;
      await loginFrom(page, context, baseURL, query);
      await submitButton(page).click();

      await expect(page).toHaveURL(destination);
    });
  }

  test("관리자는 관리자 앱으로 이동한다", async ({ page, context, baseURL }) => {
    await page.route("https://a.finditem.kr/**", (route) => route.fulfill({ body: "관리자" }));
    const server = await loginFrom(page, context, baseURL);
    server.session.user = MOCK_AUTH_ADMIN;
    await submitButton(page).click();

    await expect(page).toHaveURL("https://a.finditem.kr/admin");
  });

  test("로그인 버튼을 빠르게 두 번 눌러도 한 번만 요청한다", async ({ page, context, baseURL }) => {
    const server = await loginFrom(page, context, baseURL);
    await submitButton(page).dblclick();

    await expect(page).toHaveURL(/^http:\/\/[^/]+\/$/);
    expect(server.of("login")).toHaveLength(1);
  });

  test("아이디 기억하기를 켜고 로그인하면 다음에 이메일이 채워져 있다", async ({
    page,
    context,
    baseURL,
  }) => {
    const server = await loginFrom(page, context, baseURL);
    await page.getByText("아이디 기억하기").click();
    await submitButton(page).click();
    await expect(page).toHaveURL(/^http:\/\/[^/]+\/$/);

    server.session.loggedIn = false;
    await context.clearCookies({ name: "refresh_token" });
    await page.goto("/login/email");
    await expect(page.getByPlaceholder("이메일을 입력해주세요.")).toHaveValue(EMAIL);
    await expect(page.getByPlaceholder("비밀번호를 입력해주세요.")).toHaveValue("");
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

  test.describe("약관에 동의하지 않은 계정", () => {
    const AGREED = {
      privacyPolicyAgreed: true,
      termsOfServiceAgreed: true,
      contentPolicyAgreed: true,
      marketingConsent: true,
    };

    /** 약관 동의 화면을 열고 전체 동의로 제출합니다. 동의 요청의 본문을 기록해 돌려줍니다. */
    const agreeTerms = async (
      page: Page,
      context: BrowserContext,
      baseURL: string | undefined,
      {
        reply = { json: ok() },
        isTemporaryPassword = false,
        callbackUrl,
      }: { reply?: Reply; isTemporaryPassword?: boolean; callbackUrl?: string } = {}
    ) => {
      const server = await setupAuth(page, {
        kakao: {
          json: {
            ...MOCK_AUTH_SOCIAL_RESPONSE,
            result: {
              ...MOCK_AUTH_SOCIAL_RESPONSE.result,
              termsAgreed: false,
              isTemporaryPassword,
            },
          },
        },
      });
      const bodies: unknown[] = [];
      await page.route("**/api/users/me/terms", (route) => {
        bodies.push(route.request().postDataJSON());
        return route.fulfill(reply);
      });
      server.session.user = MOCK_AUTH_SOCIAL_USER;
      await page.goto("/login");
      if (callbackUrl) {
        await page.evaluate((url) => sessionStorage.setItem("callbackUrl", url), callbackUrl);
      }
      server.session.loggedIn = true;
      await addRefreshCookie(context, baseURL);
      await openCallback(page, "kakao");
      await page.getByText("전체 약관 동의").click();
      await page.getByRole("button", { name: "가입 완료" }).click();
      return bodies;
    };

    for (const [title, options, destination] of [
      ["동의하면 메인으로 이동한다", {}, /^http:\/\/[^/]+\/$/],
      [
        "동의하면 보던 화면으로 돌아간다",
        { callbackUrl: "/mypage/language" },
        /\/mypage\/language$/,
      ],
      [
        "임시 비밀번호이면 동의한 뒤 비밀번호 변경으로 이동한다",
        { isTemporaryPassword: true, callbackUrl: "/mypage/language" },
        /\/change-password\?reason=temporary-password$/,
      ],
    ] as const) {
      test(title, async ({ page, context, baseURL }) => {
        const bodies = await agreeTerms(page, context, baseURL, options);

        await expect(page).toHaveURL(destination);
        expect(bodies).toEqual([AGREED]);
      });
    }

    test("동의에 실패하면 약관 화면에 남는다", async ({ page, context, baseURL }) => {
      const bodies = await agreeTerms(page, context, baseURL, { reply: fail(400, "COMMON400") });

      await expect.poll(() => bodies.length).toBe(1);
      await expect(page.getByRole("button", { name: "가입 완료" })).toBeEnabled();
      await expect(page).toHaveURL(/\/auth\/kakao\/callback/);
    });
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

  test("로그아웃한 뒤에는 내 정보가 남지 않고 로그인이 필요한 화면을 열 수 없다", async ({
    page,
    context,
  }) => {
    const server = await setupAuth(page, { logout: { json: ok() } }, true);
    await page.goto("/mypage");
    await expect(page.getByText(NICKNAME).first()).toBeVisible();
    server.session.loggedIn = false;
    await page.getByRole("button", { name: "로그아웃" }).click();
    await expect(page).toHaveURL(/\/$/);
    await context.clearCookies();

    await page.getByRole("link", { name: "마이페이지" }).click();
    await expect(page.getByText("로그인 시 이용 가능합니다.")).toBeVisible();
    await expect(page.getByText(NICKNAME)).toHaveCount(0);

    await page.goto("/change-password");
    await expect(page).toHaveURL(/\/login/);
  });

  test("실패하면 안내가 보이고 마이페이지에 남는다", async ({ page }) => {
    await setupAuth(page, { logout: fail(500, "COMMON500") }, true);
    await logout(page);

    await expect(toast(page, "로그아웃에 실패했어요. 다시 시도해주세요.")).toBeVisible();
    await expect(page).toHaveURL(/\/mypage$/);
  });
});
