import { test, expect, Page } from "@playwright/test";
import { MOCK_FAR_PLACE, MOCK_MARKER, MOCK_PLACE } from "@/mock/data/main.data";
import { MOCK_POST_ITEM } from "@/mock/data/posts.data";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";

const FIRST_POST = "첫 페이지 게시글";
const SECOND_POST = "다음 페이지 게시글";

const ok = (result: unknown) => ({ isSuccess: true, code: "200", message: "OK", result });

interface MapServerOptions {
  /** 찜 추가와 취소를 이 상태 코드로 실패시킵니다. */
  favoriteErrorStatus?: number;
  /** 처음부터 찜한 장소로 응답할지 여부 */
  isFavorite?: boolean;
}

/**
 * 홈 지도가 쓰는 API를 가짜 서버로 처리합니다. 찜은 성공했을 때만 서버 데이터가 바뀝니다.
 * 요청 주소를 기록해, 지도 좌표와 레벨, 필터가 그대로 전달되는지 확인할 수 있게 합니다.
 */
const setupMapServer = async (
  page: Page,
  { favoriteErrorStatus, isFavorite = false }: MapServerOptions = {}
) => {
  const requests: { method: string; path: string; query: Record<string, string> }[] = [];
  let favorite = isFavorite;
  let releaseFavorite = () => {};
  let favoriteGate = Promise.resolve();

  await setupProtectedSessionMocks(page);
  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
  await page.route("**/_next/image**", (route) => route.abort());
  await page.route("**/api/vworld**", (route) =>
    route.fulfill({
      json: {
        response: { status: "OK", result: { items: [{ point: { x: "127.1", y: "37.5" } }] } },
      },
    })
  );
  await page.route(
    (url) => /^\/api\/(main|places)(\/|$)/.test(url.pathname),
    async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace("/api", "");
      const query = Object.fromEntries(url.searchParams);
      requests.push({ method: route.request().method(), path, query });

      const place = { ...MOCK_PLACE, isFavorite: favorite };

      if (path.endsWith("/favorites")) {
        await favoriteGate;
        if (favoriteErrorStatus) {
          return route.fulfill({
            status: favoriteErrorStatus,
            json: { isSuccess: false, code: "COMMON", message: "오류", result: null },
          });
        }
        favorite = route.request().method() === "POST";
        return route.fulfill({ json: ok({ placeId: place.placeId, isFavorite: favorite }) });
      }
      if (path === "/places") return route.fulfill({ json: ok({ places: [place] }) });
      if (path === "/main/places/search-location") {
        return route.fulfill({
          json: ok({ placeMarkers: [], places: [place, MOCK_FAR_PLACE], totalCount: 2 }),
        });
      }
      if (/^\/main\/places\/\d+\/summary$/.test(path)) return route.fulfill({ json: ok(place) });
      if (path === "/main/posts/recent-found") {
        return route.fulfill({
          json: ok([
            {
              postId: 7,
              title: "최근 습득한 우산",
              thumbnailImageUrl: "",
              createdAt: "2026-01-01",
            },
          ]),
        });
      }
      if (path === "/main/posts/marker" || path.endsWith("/nearby-post-markers")) {
        return route.fulfill({ json: MOCK_MARKER });
      }

      // 게시글 목록 세 종류는 마지막 거리와 게시글 번호를 받아 다음 페이지를 준다.
      const isFirstPage = !query.lastPostId;
      const post = {
        ...MOCK_POST_ITEM,
        id: isFirstPage ? 11 : 12,
        postId: isFirstPage ? 11 : 12,
        title: isFirstPage ? FIRST_POST : SECOND_POST,
      };
      return route.fulfill({
        json: ok({
          posts: [post],
          hasNext: isFirstPage,
          nextDistance: isFirstPage ? 30.5 : null,
          nextPostId: isFirstPage ? 11 : null,
        }),
      });
    }
  );

  return {
    getQueries: (path: string) => requests.filter((r) => r.path === path).map((r) => r.query),
    getFavoriteCalls: () =>
      requests.filter((r) => r.path.endsWith("/favorites")).map((r) => `${r.method} ${r.path}`),
    /** 찜 요청의 응답을 보류합니다. 돌려준 함수를 부르면 응답합니다. */
    holdFavorite: () => {
      favoriteGate = new Promise((resolve) => (releaseFavorite = resolve));
      return () => releaseFavorite();
    },
  };
};

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const };

/** 시트가 일부만 펼쳐져 있으므로, 목록을 담은 스크롤 영역을 끝까지 내립니다. */
const scrollSheetToEnd = (page: Page) =>
  page.getByText(FIRST_POST).evaluate((element) => {
    const scroller = element.closest(".overflow-auto");
    scroller?.scrollTo(0, scroller.scrollHeight);
  });

const CURSOR = { lastDistance: "30.5", lastPostId: "11" };

test.describe("메인 지도 데이터", () => {
  test("내 위치와 줌에 맞는 좌표와 레벨로 마커와 최근 습득물을 조회한다", async ({
    page,
    context,
  }) => {
    const { getQueries } = await setupMapServer(page);
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 37.51, longitude: 127.02 });
    await page.goto("/", GOTO_OPTS);

    await expect(page.getByText("최근 습득한 우산")).toBeVisible({ timeout: 30_000 });
    const expected = { latitude: "37.51", longitude: "127.02", level: "5" };
    await expect.poll(() => getQueries("/main/posts/marker").at(-1)).toEqual(expected);
    await expect.poll(() => getQueries("/main/posts/recent-found").at(-1)).toEqual(expected);
  });

  test("게시글 피드는 필터로 조회하고 끝까지 내리면 다음 페이지를 잇는다", async ({ page }) => {
    const { getQueries } = await setupMapServer(page);
    await page.goto("/?feed=post&post-type=find&category=wallet", GOTO_OPTS);

    await expect(page.getByText(FIRST_POST)).toBeVisible({ timeout: 30_000 });
    await scrollSheetToEnd(page);
    await expect(page.getByText(SECOND_POST)).toBeVisible();

    const firstPage = {
      latitude: "37.544583",
      longitude: "127.055972",
      level: "5",
      size: "10",
      postType: "FOUND",
      category: "WALLET",
    };
    expect(getQueries("/main/posts/search-location")).toEqual([
      firstPage,
      { ...firstPage, ...CURSOR },
    ]);
  });

  test("게시글 피드의 필터를 바꾸면 그 필터로 다시 조회한다", async ({ page }) => {
    const { getQueries } = await setupMapServer(page);
    await page.goto("/?feed=post&post-type=find", GOTO_OPTS);
    await expect(page.getByText(FIRST_POST)).toBeVisible({ timeout: 30_000 });

    await page.getByRole("button", { name: "분실물" }).last().click();

    await expect
      .poll(() => getQueries("/main/posts/search-location").at(-1)?.postType)
      .toBe("LOST");
  });

  test("주소를 검색하면 그 좌표와 검색어로 게시글을 조회한다", async ({ page }) => {
    const { getQueries } = await setupMapServer(page);
    await page.goto(`/?search=${encodeURIComponent("성수역")}`, GOTO_OPTS);

    await expect(page.getByText(FIRST_POST)).toBeVisible({ timeout: 30_000 });
    expect(getQueries("/main/posts/search-location")[0]).toEqual({
      latitude: "37.5",
      longitude: "127.1",
      level: "5",
      size: "10",
      keyword: "성수역",
    });
  });

  test("게시글 마커를 고르면 그 주변 게시글을 이어서 보여 준다", async ({ page }) => {
    const { getQueries } = await setupMapServer(page);
    await page.goto("/?marker-id=18&post-type=lost", GOTO_OPTS);

    await expect(page.getByText(FIRST_POST)).toBeVisible({ timeout: 30_000 });
    await scrollSheetToEnd(page);
    await expect(page.getByText(SECOND_POST)).toBeVisible();

    const firstPage = { level: "5", size: "10", postType: "LOST" };
    expect(getQueries("/main/posts/18/summary")).toEqual([firstPage, { ...firstPage, ...CURSOR }]);
  });

  test("장소를 고르면 반경 안의 장소와 근처 분실물을 보여 준다", async ({ page }) => {
    const { getQueries } = await setupMapServer(page);
    await page.goto("/?place=cafe&place-id=1", GOTO_OPTS);

    await expect(page.getByText(MOCK_PLACE.name)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(MOCK_FAR_PLACE.name)).toBeHidden();
    expect(getQueries("/main/places/search-location").at(-1)).toEqual({
      latitude: "37.544583",
      longitude: "127.055972",
      level: "5",
      type: "CAFE",
    });

    await page.getByRole("tab", { name: "근처 분실물" }).click();
    await expect(page.getByText(FIRST_POST)).toBeVisible();
    await page.getByRole("button", { name: "더 보기" }).click();
    await expect(page.getByText(SECOND_POST)).toBeVisible();
    expect(getQueries("/main/places/1/nearby-posts")).toEqual([{}, CURSOR]);
    expect(getQueries("/main/places/1/nearby-post-markers")[0]).toEqual({});
  });
});

test.describe("장소 찜", () => {
  const getFavoriteButton = (page: Page) =>
    page.getByRole("button", { name: `${MOCK_PLACE.name} 즐겨찾기` });

  test.beforeEach(async ({ context, baseURL }) => {
    await addRefreshCookie(context, baseURL);
  });

  for (const [screen, url] of [
    ["장소 필터 목록", "/?place=cafe"],
    ["장소 상세", "/?place=cafe&place-id=1"],
  ]) {
    test(`${screen}에서 찜하면 응답 전에 바뀌고 성공 안내가 보인다`, async ({ page }) => {
      const { getFavoriteCalls, holdFavorite } = await setupMapServer(page);
      await page.goto(url, GOTO_OPTS);
      const button = getFavoriteButton(page);
      await expect(button).toHaveAttribute("aria-pressed", "false", { timeout: 30_000 });

      const release = holdFavorite();
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(button).toBeDisabled();
      release();

      await expect(page.getByText("가보고 싶은 장소에 저장했어요.")).toBeVisible();
      await expect(button).toBeEnabled();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      expect(getFavoriteCalls()).toEqual(["POST /places/1/favorites"]);
    });
  }

  test("찜을 취소하면 목록을 다시 조회하고 취소 안내가 보인다", async ({ page }) => {
    const { getFavoriteCalls, getQueries } = await setupMapServer(page, { isFavorite: true });
    await page.goto("/?place=cafe", GOTO_OPTS);
    const button = getFavoriteButton(page);
    await expect(button).toHaveAttribute("aria-pressed", "true", { timeout: 30_000 });
    const listCallCount = getQueries("/places").length;

    await button.click();

    await expect(page.getByText("가보고 싶은 장소에서 뺐어요.")).toBeVisible();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => getQueries("/places").length).toBeGreaterThan(listCallCount);
    expect(getFavoriteCalls()).toEqual(["DELETE /places/1/favorites"]);
  });

  for (const [action, isFavorite, message] of [
    ["찜", false, "장소 저장에 실패했어요."],
    ["찜 취소", true, "장소 저장 취소에 실패했어요."],
  ] as const) {
    test(`${action}에 실패하면 원래대로 돌아오고 실패 안내가 보인다`, async ({ page }) => {
      const { holdFavorite } = await setupMapServer(page, { favoriteErrorStatus: 500, isFavorite });
      await page.goto("/?place=cafe", GOTO_OPTS);
      const button = getFavoriteButton(page);
      await expect(button).toHaveAttribute("aria-pressed", String(isFavorite), { timeout: 30_000 });

      const release = holdFavorite();
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", String(!isFavorite));
      release();

      await expect(page.getByText(message)).toBeVisible();
      await expect(button).toHaveAttribute("aria-pressed", String(isFavorite));
    });
  }

  test("로그인이 필요하면 보던 화면을 담아 로그인 화면으로 이동한다", async ({ page, context }) => {
    await context.clearCookies();
    await setupMapServer(page, { favoriteErrorStatus: 401 });
    await page.route("**/api/auth/refresh", (route) =>
      route.fulfill({
        status: 401,
        json: { isSuccess: false, code: "AUTH401", message: "인증 실패", result: null },
      })
    );
    await page.goto("/?place=cafe", GOTO_OPTS);
    await getFavoriteButton(page).click({ timeout: 30_000 });

    await page.waitForURL(
      (url) =>
        url.pathname.endsWith("/login") && url.searchParams.get("callbackUrl") === "/?place=cafe"
    );
  });
});
