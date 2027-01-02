import { expect, test, type Page } from "@playwright/test";
import { MOCK_AUTH_LOGIN_FORM, MOCK_AUTH_SOCIAL_USER, MOCK_AUTH_USER } from "@/mock/data/auth.data";
import { MOCK_PLACE } from "@/mock/data/main.data";
import {
  MOCK_PREFERRED_LANGUAGE_RESPONSE,
  MOCK_USERS_ME_ACTIVITY_GROUP,
  MOCK_USERS_ME_COMMENT,
  MOCK_USERS_ME_TEMPERATURE,
} from "@/mock/data/mypage.data";
import { MOCK_POST_ITEM } from "@/mock/data/posts.data";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";

const ok = (result: unknown = null) => ({
  json: { isSuccess: true, code: "COMMON200", message: "OK", result },
});
const fail = (status: number, code = "COMMON500") => ({
  status,
  json: { isSuccess: false, code, message: "실패", result: null },
});

type Reply = { status?: number; json: unknown };
type Replies = Record<string, Reply | ((search: URLSearchParams) => Reply)>;

/** `/users/me` 하위 API의 응답을 "메서드 경로"로 정하고 요청을 기록합니다. 정하지 않은 요청은 끊습니다. */
const setupUser = async (page: Page, replies: Replies, user = MOCK_AUTH_USER) => {
  const requests: { key: string; search: Record<string, string>; body: string | null }[] = [];

  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
  await setupProtectedSessionMocks(page);
  await page.route(
    (url) => /\/api\/users\/me(\/|$)/.test(url.pathname),
    (route) => {
      const request = route.request();
      const { pathname, searchParams } = new URL(request.url());
      const key = `${request.method()} ${pathname.replace(/^\/api\/users\/me\/?/, "")}`.trim();
      if (key === "GET") return route.fulfill({ json: user });
      requests.push({ key, search: Object.fromEntries(searchParams), body: request.postData() });
      const reply = replies[key];
      if (!reply) return route.abort();
      return route.fulfill(typeof reply === "function" ? reply(searchParams) : reply);
    }
  );

  return {
    of: (key: string) => requests.filter((request) => request.key === key),
    bodies: (key: string) =>
      requests.filter((request) => request.key === key).map(({ body }) => JSON.parse(body ?? "")),
  };
};

const toast = (page: Page, message: string) => page.getByText(message, { exact: true }).first();

test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

test.describe("마이페이지", () => {
  test("내 닉네임과 찾길 온도가 보인다", async ({ page }) => {
    await setupUser(page, { "GET temperature": ok(MOCK_USERS_ME_TEMPERATURE) });
    await page.goto("/mypage");

    await expect(page.getByText(MOCK_AUTH_USER.result.nickname).first()).toBeVisible();
    await expect(page.getByText(/42\.3/).first()).toBeVisible();
  });
});

test.describe("마이페이지 목록", () => {
  const post = (title: string) => ({ ...MOCK_POST_ITEM, title });
  const activity = (title: string) => ({
    ...MOCK_USERS_ME_ACTIVITY_GROUP,
    activities: [{ ...MOCK_USERS_ME_ACTIVITY_GROUP.activities[0], title }],
  });

  const LISTS = [
    {
      path: "posts",
      query:
        "status=found&find-status=searching&category=wallet&startDate=2026-01-01&endDate=2026-01-31&keyword=지갑",
      search: {
        postType: "FOUND",
        postStatus: "SEARCHING",
        category: "WALLET",
        startDate: "2026-01-01",
        endDate: "2026-01-31",
        keyword: "지갑",
        size: "10",
      },
      page: (titles: string[]) => ({ postList: titles.map(post), postCount: titles.length }),
      empty: "아직 작성한 게시글이 없어요.",
    },
    {
      path: "favorites",
      query: "region=서울&status=lost&category=bag&keyword=가방",
      search: {
        address: "서울",
        postType: "LOST",
        category: "BAG",
        keyword: "가방",
        size: "10",
      },
      page: (titles: string[]) => ({ postList: titles.map(post), postCount: titles.length }),
      empty: "아직 즐겨찾기한 게시글이 없어요.",
    },
    {
      path: "comments",
      query: "simpleSort=oldest&startDate=2026-01-01&endDate=2026-01-31&keyword=역무실",
      search: {
        sort: "OLDEST",
        startDate: "2026-01-01",
        endDate: "2026-01-31",
        keyword: "역무실",
        size: "10",
      },
      page: (titles: string[]) => ({
        comments: titles.map((content, index) => ({
          ...MOCK_USERS_ME_COMMENT,
          commentId: content.length * 10 + index,
          content,
        })),
      }),
      empty: "아직 작성한 댓글이 없어요.",
    },
    {
      path: "activities",
      query: "activity=inquiry&startDate=2026-01-01&endDate=2026-01-31&keyword=문의",
      search: {
        type: "INQUIRY",
        startDate: "2026-01-01",
        endDate: "2026-01-31",
        keyword: "문의",
        size: "10",
      },
      page: (titles: string[]) => ({ activities: titles.map(activity) }),
      empty: "아직 활동 내역이 없어요.",
    },
  ];

  for (const { path, query, search, page: result, empty } of LISTS) {
    const key = `GET ${path}`;

    test(`${path}: 다음 페이지를 커서로 이어서 불러온다`, async ({ page }) => {
      const server = await setupUser(page, {
        [key]: (params) =>
          params.has("cursor")
            ? ok({ ...result(["두 번째 항목"]), nextCursor: null, hasNext: false })
            : ok({ ...result(["첫 항목"]), nextCursor: 77, hasNext: true }),
      });
      await page.goto(`/mypage/${path}`);

      await expect(page.getByText("첫 항목")).toBeVisible();
      await expect(page.getByText("두 번째 항목")).toBeVisible();
      expect(server.of(key).map(({ search }) => search.cursor)).toEqual([undefined, "77"]);
    });

    test(`${path}: 주소의 필터와 검색어로 조회한다`, async ({ page }) => {
      const server = await setupUser(page, {
        [key]: ok({ ...result([]), nextCursor: null, hasNext: false }),
      });
      await page.goto(`/mypage/${path}?${query}`);

      await expect(page.getByText(empty)).toBeVisible();
      expect(server.of(key)[0].search).toEqual(search);
    });

    test(`${path}: 불러오지 못하면 안내가 보인다`, async ({ page }) => {
      await setupUser(page, { [key]: fail(400, "COMMON400") });
      await page.goto(`/mypage/${path}`);

      await expect(toast(page, "목록을 불러오는데 실패했어요")).toBeVisible();
    });
  }

  test("찜한 장소를 이어서 불러오고 종류를 고르면 그 종류로 조회한다", async ({ page }) => {
    const cafe = { ...MOCK_PLACE, isFavorite: true };
    const popup = { ...cafe, placeId: 2, name: "한남 팝업", type: "POPUP" };
    const server = await setupUser(page, {
      "GET favorite-places": (params) => {
        if (params.get("type") === "POPUP" || params.has("lastFavoriteUpdatedAt")) {
          return ok({ places: [popup], hasNext: false, nextFavoriteUpdatedAt: null });
        }
        return ok({ places: [cafe], hasNext: true, nextFavoriteUpdatedAt: "2026-01-30T10:00:00" });
      },
    });
    await page.goto("/mypage/favorite-places");
    const places = page.getByRole("listitem").filter({ has: page.locator("img") });

    await expect(places.filter({ hasText: cafe.name })).toBeVisible();
    await expect(places.filter({ hasText: popup.name })).toBeVisible();

    await page.getByRole("button", { name: "팝업" }).first().click();
    await expect(places.filter({ hasText: cafe.name })).toBeHidden();
    await expect(places.filter({ hasText: popup.name })).toBeVisible();
    expect(server.of("GET favorite-places").map(({ search }) => search)).toEqual([
      { size: "20" },
      { size: "20", lastFavoriteUpdatedAt: "2026-01-30T10:00:00" },
      { size: "20", type: "POPUP" },
    ]);
  });
});

test.describe("프로필 수정", () => {
  const NEW_NICKNAME = "새닉네임";
  const UPDATED = ok({ ...MOCK_AUTH_USER.result, nickname: NEW_NICKNAME });

  const openProfile = async (page: Page, reply: Reply) => {
    const server = await setupUser(page, { PATCH: reply });
    await page.route("**/api/auth/check-nickname**", (route) => route.fulfill(ok()));
    await page.goto("/mypage/profile");
    return server;
  };

  const submitNickname = async (page: Page) => {
    await page.getByPlaceholder(MOCK_AUTH_USER.result.nickname).fill(NEW_NICKNAME);
    await page.getByRole("button", { name: "중복 확인" }).click();
    await expect(toast(page, "사용할 수 있는 닉네임이에요.")).toBeVisible();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "설정 완료" }).click();
  };

  test("닉네임을 바꾸면 다시 조회하지 않아도 마이페이지에 바로 보인다", async ({ page }) => {
    const server = await openProfile(page, UPDATED);
    await submitNickname(page);

    await expect(toast(page, "프로필을 변경했어요")).toBeVisible();
    await expect(page).toHaveURL(/\/mypage$/);
    await expect(page.getByText(NEW_NICKNAME).first()).toBeVisible();
    expect(server.of("PATCH")).toHaveLength(1);
    expect(server.of("PATCH")[0].body).toContain(`"nickname":"${NEW_NICKNAME}"`);
  });

  test("프로필 사진을 올리면 파일을 함께 보낸다", async ({ page }) => {
    const server = await openProfile(page, UPDATED);
    await expect(page.getByPlaceholder(MOCK_AUTH_USER.result.nickname)).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({
      name: "profile.png",
      mimeType: "image/png",
      buffer: Buffer.from("e2e"),
    });
    await page.getByRole("button", { name: "설정 완료" }).click();

    await expect(page).toHaveURL(/\/mypage$/);
    const [{ body }] = server.of("PATCH");
    expect(body).toContain('name="profileImage"; filename="profile.png"');
    expect(body).not.toContain("deleteProfileImage");
  });

  test("프로필 사진을 지우면 삭제로 보낸다", async ({ page }) => {
    const server = await openProfile(page, UPDATED);
    await page.getByRole("button", { name: "프로필 이미지 변경 버튼" }).click();
    await page.getByText("프로필 이미지 삭제", { exact: true }).click();
    await page.getByRole("button", { name: "설정 완료" }).click();

    await expect(page).toHaveURL(/\/mypage$/);
    expect(server.of("PATCH")[0].body).toContain('"deleteProfileImage":true');
  });

  test("그사이 닉네임이 중복되면 안내가 보이고 화면에 남는다", async ({ page }) => {
    await openProfile(page, fail(409, "AUTH409-NICKNAME_DUPLICATED"));
    await submitNickname(page);

    await expect(
      toast(page, "이미 사용 중인 닉네임이에요. 다른 닉네임으로 다시 시도해 주세요")
    ).toBeVisible();
    await expect(page).toHaveURL(/\/mypage\/profile$/);
  });

  test("없는 회원이면 안내하고 로그인 화면으로 이동한다", async ({ page }) => {
    await openProfile(page, fail(404, "USER404-NOT_FOUND"));
    await submitNickname(page);

    await expect(toast(page, "회원이 아니에요. 로그인을 해주세요")).toBeVisible();
    await expect(page).toHaveURL(/\/login\?reason=session-expired/);
  });
});

test.describe("비밀번호 변경", () => {
  const { password: CURRENT } = MOCK_AUTH_LOGIN_FORM;
  const NEXT = "NewPass1!";

  const verify = async (page: Page) => {
    await page.goto("/change-password");
    await page.getByPlaceholder("현재 비밀번호를 입력해주세요.").fill(CURRENT);
    await page.getByRole("button", { name: "비밀번호 확인" }).click();
  };

  const change = async (page: Page) => {
    await verify(page);
    await expect(page.getByText("비밀번호가 일치합니다.")).toBeVisible();
    await page.getByPlaceholder("새 비밀번호를 입력해주세요.").fill(NEXT);
    await page.getByPlaceholder("비밀번호를 한 번 더 입력해 주세요.").fill(NEXT);
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "변경 완료" }).click();
  };

  test("현재 비밀번호를 확인하고 바꾸면 마이페이지로 이동한다", async ({ page }) => {
    const server = await setupUser(page, {
      "POST password/verify": ok(""),
      "PATCH password": ok(""),
    });
    await change(page);

    await expect(toast(page, "비밀번호 변경이 완료되었어요")).toBeVisible();
    await expect(page).toHaveURL(/\/mypage$/);
    expect(server.bodies("POST password/verify")).toEqual([{ currentPassword: CURRENT }]);
    expect(server.bodies("PATCH password")).toEqual([
      { newPassword: NEXT, newPasswordConfirm: NEXT },
    ]);
  });

  test("변경에 실패하면 안내가 보이고 화면에 남는다", async ({ page }) => {
    await setupUser(page, { "POST password/verify": ok(""), "PATCH password": fail(400) });
    await change(page);

    await expect(toast(page, "비밀번호 변경에 실패했어요")).toBeVisible();
    await expect(page).toHaveURL(/\/change-password$/);
  });

  test("현재 비밀번호가 틀리면 비밀번호 찾기로 갈 수 있다", async ({ page }) => {
    await setupUser(page, {
      "POST password/verify": fail(400, "USER400-PASSWORD_INCORRECT"),
    });
    await verify(page);

    await expect(page.getByText("비밀번호가 일치하지 않습니다.")).toBeVisible();
    await page.getByRole("button", { name: "비밀번호 찾기" }).click();
    await expect(page).toHaveURL(/\/find-pw$/);
  });
});

test.describe("회원 탈퇴", () => {
  const { password: PASSWORD } = MOCK_AUTH_LOGIN_FORM;

  const enterPassword = async (page: Page) => {
    await page.goto("/mypage/delete-account");
    await page.getByText("잘 사용하지 않아요").click();
    await page.getByText("기타", { exact: true }).click();
    await page.getByPlaceholder("서비스를 탈퇴하려는 이유를 작성해 주세요.").fill("쉬려고 합니다.");
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByPlaceholder("현재 비밀번호를 입력해 주세요.").fill(PASSWORD);
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "탈퇴하기" }).click();
  };

  const confirm = async (page: Page) => {
    await expect(page.getByText("정말로 탈퇴하시겠습니까?")).toBeVisible();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "탈퇴하기" }).last().click();
  };

  test("이유와 비밀번호를 입력하고 확인하면 탈퇴한다", async ({ page }) => {
    const server = await setupUser(page, { "POST password/verify": ok(""), DELETE: ok() });
    await enterPassword(page);
    await confirm(page);

    await expect(page.getByText("회원 탈퇴가 완료되었습니다.")).toBeVisible();
    expect(server.bodies("POST password/verify")).toEqual([{ currentPassword: PASSWORD }]);
    expect(server.bodies("DELETE")).toEqual([
      { reasons: ["NOT_USING", "OTHER"], otherReason: "쉬려고 합니다." },
    ]);
  });

  test("비밀번호가 틀리면 안내가 보이고 탈퇴하지 않는다", async ({ page }) => {
    const server = await setupUser(page, {
      "POST password/verify": fail(400, "USER400-PASSWORD_INCORRECT"),
    });
    await enterPassword(page);

    await expect(toast(page, "비밀번호가 일치하지 않아요")).toBeVisible();
    await expect(page.getByText("정말로 탈퇴하시겠습니까?")).toBeHidden();
    expect(server.of("DELETE")).toHaveLength(0);
  });

  test("소셜 계정은 비밀번호 없이 확인만 하고 탈퇴한다", async ({ page }) => {
    const server = await setupUser(page, { DELETE: ok() }, MOCK_AUTH_SOCIAL_USER);
    await page.goto("/mypage/delete-account");
    await page.getByText("사용이 어려워요").click();
    await page.getByRole("button", { name: "탈퇴하기" }).click();
    await confirm(page);

    await expect(page.getByText("회원 탈퇴가 완료되었습니다.")).toBeVisible();
    expect(server.bodies("DELETE")).toEqual([{ reasons: ["DIFFICULT_TO_USE"] }]);
  });
});

test.describe("언어 설정", () => {
  const chooseEnglish = async (page: Page) => {
    await page.goto("/mypage/language");
    await page.getByText("English", { exact: true }).click();
    await page.getByRole("button", { name: "변경하기" }).click();
  };

  test("영어를 고르면 저장하고 영어 마이페이지로 이동한다", async ({ page }) => {
    const server = await setupUser(page, {
      "GET preferred-language": { json: MOCK_PREFERRED_LANGUAGE_RESPONSE },
      "PATCH preferred-language": ok({ preferredLanguage: "EN" }),
    });
    await chooseEnglish(page);

    await expect(page).toHaveURL(/\/en\/mypage$/);
    expect(server.bodies("PATCH preferred-language")).toEqual([{ preferredLanguage: "EN" }]);
  });

  test("저장에 실패하면 언어를 바꾸지 않고 화면에 남는다", async ({ page }) => {
    const server = await setupUser(page, {
      "GET preferred-language": { json: MOCK_PREFERRED_LANGUAGE_RESPONSE },
      "PATCH preferred-language": fail(400),
    });
    await chooseEnglish(page);

    await expect.poll(() => server.of("PATCH preferred-language").length).toBe(1);
    await expect(page.getByRole("button", { name: "변경하기" })).toBeEnabled();
    await expect(page).toHaveURL(/[^n]\/mypage\/language$/);
  });
});
