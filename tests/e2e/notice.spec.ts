import { test, expect, Page, Request } from "@playwright/test";
import { MOCK_AUTH_COOKIE, MOCK_AUTH_REFRESH_RESPONSE } from "@/mock/data/auth.data";
import {
  addRefreshCookie,
  resolveE2ECookieHostname,
  setupProtectedSessionMocks,
} from "./utils/auth";
import {
  MOCK_NOTICE_COMMENTS_EMPTY_FIRST_PAGE,
  MOCK_NOTICE_DETAIL_HEADER_RESULT,
  MOCK_NOTICE_ITEMS,
  MOCK_NOTICES_RESPONSE,
  MOCK_USERS_ME_NOTICE_HEADER_ADMIN,
  MOCK_USERS_ME_NOTICE_HEADER_USER,
  createMockNoticeDetailHeaderResponse,
} from "@/mock/data/notice.data";

const NAV_WAIT_OPTS = { timeout: 25_000, waitUntil: "commit" as const };

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

async function setupNoticeMocks(page: Page, usersMe: typeof MOCK_USERS_ME_NOTICE_HEADER_USER) {
  await page.route("**/api/users/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(usersMe),
    })
  );

  await page.route("**/api/notices**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (/^\/api\/notices\/\d+\/comments/.test(path)) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_NOTICE_COMMENTS_EMPTY_FIRST_PAGE),
      });
      return;
    }

    const detailMatch = path.match(/^\/api\/notices\/(\d+)$/);
    if (detailMatch) {
      const id = Number(detailMatch[1]);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(createMockNoticeDetailHeaderResponse(id)),
      });
      return;
    }

    if (path === "/api/notices") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_NOTICES_RESPONSE),
      });
      return;
    }

    await route.continue();
  });
}

test.describe("공지사항 목록", () => {
  test.describe.configure({ mode: "serial", timeout: 120_000 });

  test.describe("일반 사용자", () => {
    test.beforeEach(async ({ page }) => {
      page.setDefaultNavigationTimeout(90_000);
      await setupNoticeMocks(page, MOCK_USERS_ME_NOTICE_HEADER_USER);
      await page.goto("/notice", GOTO_OPTS);
    });

    test("헤더·검색·목록이 보인다", async ({ page }) => {
      await expect(page.getByRole("heading", { name: "공지사항", level: 2 })).toBeVisible();
      // h1 문구가 "공지사항 페이지"에서 서비스명을 담은 제목으로 바뀌어도 통과하도록 핵심 단어만 확인한다.
      await expect(page.locator("h1.sr-only", { hasText: "공지사항" })).toBeAttached();

      await expect(page.getByPlaceholder("제목, 내용을 입력해 주세요.")).toBeVisible();
      await expect(page.getByRole("button", { name: "공지사항 정렬 필터" })).toBeVisible();

      await expect(page.getByText("서비스 점검 안내")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("이벤트: 분실물 찾기 캠페인")).toBeVisible({ timeout: 30_000 });
    });

    test("공지 클릭 시 상세 페이지로 이동하고 제목이 보인다", async ({ page }) => {
      test.setTimeout(90_000);
      const noticeLink = page.locator('a[href="/notice/1"]');
      await expect(noticeLink).toBeVisible({ timeout: 30_000 });
      await noticeLink.click();

      await expect(page).toHaveURL(/\/notice\/1\/?$/, { timeout: 35_000 });

      const titleHeading = page.getByRole("heading", { name: /서비스 점검 안내/, level: 1 });
      await expect(titleHeading).toBeVisible({ timeout: 30_000 });
    });

    test("검색어 제출 시 keyword 쿼리가 반영된다", async ({ page }) => {
      const keyword = "e2e검색";
      await page.getByPlaceholder("제목, 내용을 입력해 주세요.").fill(keyword);
      await page.getByPlaceholder("제목, 내용을 입력해 주세요.").press("Enter");

      await expect(page).toHaveURL(
        new RegExp(`[?&](?:keyword|noticeSearch)=${encodeURIComponent(keyword)}`),
        { timeout: 15_000 }
      );
    });

    test('정렬에서 "조회 많은 순" 선택 시 sortType이 반영된다', async ({ page }) => {
      test.setTimeout(60_000);
      await expect(page.getByText("서비스 점검 안내")).toBeVisible({ timeout: 30_000 });

      const filterBtn = page.getByRole("button", { name: "공지사항 정렬 필터" });
      await filterBtn.scrollIntoViewIfNeeded();
      await filterBtn.click();

      const sortOption = page.getByRole("button", { name: "조회 많은 순" });
      await expect(sortOption).toBeVisible({ timeout: 30_000 });
      await sortOption.click();

      await expect(page).toHaveURL(/sortType=most_viewed/, { timeout: 15_000 });
      await expect(page.getByRole("button", { name: "공지사항 정렬 필터" })).toContainText(
        "조회 많은 순"
      );
    });
  });

  test.describe("관리자", () => {
    test.beforeEach(async ({ page, context, baseURL }) => {
      page.setDefaultNavigationTimeout(90_000);
      await context.addCookies([
        { ...MOCK_AUTH_COOKIE, domain: resolveE2ECookieHostname(baseURL) },
      ]);
      await page.route("**/api/auth/refresh", (route) =>
        route.fulfill({ json: MOCK_AUTH_REFRESH_RESPONSE })
      );
      await setupNoticeMocks(page, MOCK_USERS_ME_NOTICE_HEADER_ADMIN);
      await page.goto("/notice", GOTO_OPTS);
    });

    test("관리자일 때 공지 작성 플로팅 버튼이 보인다", async ({ page }) => {
      await expect(page.getByRole("button", { name: "공지사항 작성 페이지 이동" })).toBeVisible();
    });
  });
});

const NOTICE_ID = 1;
const [NOTICE, SECOND_NOTICE, , , LAST_NOTICE] = MOCK_NOTICE_ITEMS;

const ok = (result: unknown) => ({ isSuccess: true, code: "200", message: "OK", result });
const FAIL_RESPONSE = {
  status: 500,
  json: { isSuccess: false, code: "COMMON500", message: "오류", result: null },
};

interface NoticeApiMockOptions {
  /** 추천, 추천 취소, 삭제 요청을 모두 500으로 실패시킬지 여부 */
  failMutations?: boolean;
  /** 공지 상세 조회를 500으로 실패시킬지 여부 */
  failDetail?: boolean;
  /** 추천 요청이 이 Promise가 끝난 뒤에 응답합니다. */
  likeGate?: Promise<void>;
  /** 공지 목록 한 페이지의 개수 */
  pageSize?: number;
}

/**
 * 공지 목록, 상세, 추천, 삭제 API를 가짜 응답으로 처리합니다.
 * 추천과 삭제가 성공하면 서버 데이터가 바뀌므로, 목록은 다시 조회해야만 결과가 보입니다.
 * 목록 요청의 주소와 변경 요청을 기록해 돌려줍니다.
 */
const setupNoticeApiMocks = async (
  page: Page,
  { failMutations, failDetail, likeGate, pageSize = 10 }: NoticeApiMockOptions = {}
) => {
  const listRequests: URL[] = [];
  const mutations: Request[] = [];
  let notices = MOCK_NOTICE_ITEMS;
  let likeStatus = false;

  await page.route(
    (url) => /^\/api\/(admin\/)?notices(\/|$)/.test(url.pathname),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());

      if (request.method() === "GET") {
        if (url.pathname === "/api/notices") {
          listRequests.push(url);
          const start = Number(url.searchParams.get("cursor") ?? 0);
          const end = start + pageSize;
          const hasNext = notices.length > end;
          return route.fulfill({
            json: ok({
              content: notices.slice(start, end),
              nextCursor: hasNext ? end : null,
              hasNext,
            }),
          });
        }
        if (url.pathname.endsWith("/comments")) {
          return route.fulfill({ json: MOCK_NOTICE_COMMENTS_EMPTY_FIRST_PAGE });
        }
        const notice = notices.find(({ noticeId }) => noticeId === NOTICE_ID);
        if (failDetail || !notice) return route.fulfill(FAIL_RESPONSE);
        return route.fulfill({
          json: ok({
            ...MOCK_NOTICE_DETAIL_HEADER_RESULT,
            likeCount: notice.likeCount,
            likeStatus,
          }),
        });
      }

      mutations.push(request);
      await likeGate;
      if (failMutations) return route.fulfill(FAIL_RESPONSE);

      if (url.pathname.endsWith("/like")) {
        likeStatus = request.method() === "POST";
        notices = notices.map((notice) =>
          notice.noticeId === NOTICE_ID
            ? { ...notice, likeCount: notice.likeCount + (likeStatus ? 1 : -1) }
            : notice
        );
      } else {
        notices = notices.filter(({ noticeId }) => noticeId !== NOTICE_ID);
      }
      return route.fulfill({ json: ok(null) });
    }
  );

  return {
    listRequests,
    getMutationCalls: () =>
      mutations.map((request) => `${request.method()} ${new URL(request.url()).pathname}`),
  };
};

const likeButton = (page: Page) => page.getByRole("button", { name: "좋아요", exact: true });
const unlikeButton = (page: Page) => page.getByRole("button", { name: "좋아요 취소" });

/** 추천 버튼은 브라우저에서 상세를 조회한 뒤에 활성화되므로, 활성화되면 바로 누를 수 있습니다. */
const openNotice = async (page: Page) => {
  await page.goto(`/notice/${NOTICE_ID}`, GOTO_OPTS);
  await expect(likeButton(page)).toBeEnabled({ timeout: 30_000 });
};

const noticeLink = (page: Page) => page.locator(`a[href="/notice/${NOTICE_ID}"]`);

/** 목록을 거쳐 상세로 들어갑니다. 목록이 캐시에 남으므로, 돌아왔을 때 다시 조회하는지 확인할 수 있습니다. */
const openNoticeFromList = async (page: Page) => {
  await page.goto("/notice", GOTO_OPTS);
  await noticeLink(page).click({ timeout: 30_000 });
  await expect(likeButton(page)).toBeEnabled({ timeout: 30_000 });
};

const confirmNoticeDelete = async (page: Page) => {
  await page.getByRole("button", { name: "공지 관리 메뉴" }).click();
  await page.getByRole("button", { name: "게시글 삭제하기" }).click();
  await page.getByRole("button", { name: "삭제하기", exact: true }).click();
};

test.describe("공지사항 조회", () => {
  test.beforeEach(({ page }) => setupNoticeMocks(page, MOCK_USERS_ME_NOTICE_HEADER_USER));

  test("주소의 검색 조건을 목록 요청에 그대로 넘긴다", async ({ page }) => {
    const { listRequests } = await setupNoticeApiMocks(page);
    await page.goto("/notice?category=EVENT&keyword=캠페인&sortType=most_viewed", GOTO_OPTS);
    await expect(page.locator('a[href="/notice/2"]')).toBeVisible({ timeout: 30_000 });

    expect(Object.fromEntries(listRequests[0].searchParams)).toEqual({
      size: "10",
      category: "EVENT",
      keyword: "캠페인",
      sortType: "MOST_VIEWED",
    });
  });

  test("목록 끝까지 내리면 다음 페이지를 이어서 보여 준다", async ({ page }) => {
    const { listRequests } = await setupNoticeApiMocks(page, { pageSize: 4 });
    await page.goto("/notice", GOTO_OPTS);
    await expect(page.getByText(NOTICE.title)).toBeVisible({ timeout: 30_000 });
    await page.mouse.wheel(0, 2_000);

    await expect(page.getByText(LAST_NOTICE.title)).toBeVisible();
    await expect(page.getByText(NOTICE.title)).toBeAttached();
    expect(listRequests.map((url) => url.searchParams.get("cursor"))).toEqual([null, "4"]);
  });

  test("상세 조회가 실패하면 안내 토스트를 보여 주고 목록으로 이동한다", async ({ page }) => {
    await setupNoticeApiMocks(page, { failDetail: true });
    await page.goto(`/notice/${NOTICE_ID}`, GOTO_OPTS);

    await expect(page.getByText("공지사항 불러오기에 실패했어요")).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/notice$/);
  });
});

test.describe("공지사항 추천과 삭제", () => {
  test.beforeEach(async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupProtectedSessionMocks(page);
    await page.route("**/api/users/me", (route) =>
      route.fulfill({ json: MOCK_USERS_ME_NOTICE_HEADER_ADMIN })
    );
  });

  test("추천하면 응답 전에 화면이 먼저 바뀌고, 다시 누르면 취소된다", async ({ page }) => {
    let respond = () => {};
    const likeGate = new Promise<void>((resolve) => (respond = resolve));
    const { getMutationCalls } = await setupNoticeApiMocks(page, { likeGate });
    await openNotice(page);

    await likeButton(page).click();
    await expect(unlikeButton(page)).toHaveText(`추천 ${NOTICE.likeCount + 1}회`);
    await expect(page.getByText("공지사항 좋아요를 등록했어요")).toBeHidden();

    respond();
    await expect(page.getByText("공지사항 좋아요를 등록했어요")).toBeVisible();

    await unlikeButton(page).click();
    await expect(page.getByText("공지사항 좋아요를 삭제했어요")).toBeVisible();
    await expect(likeButton(page)).toHaveText(`추천 ${NOTICE.likeCount}회`);
    expect(getMutationCalls()).toEqual(["POST /api/notices/1/like", "DELETE /api/notices/1/like"]);
  });

  test("추천이 실패하면 안내 토스트가 보이고 원래 개수로 돌아온다", async ({ page }) => {
    await setupNoticeApiMocks(page, { failMutations: true });
    await openNotice(page);

    await likeButton(page).click();

    await expect(page.getByText("좋아요 등록에 실패했어요")).toBeVisible();
    await expect(likeButton(page)).toHaveText(`추천 ${NOTICE.likeCount}회`);
  });

  test("추천한 뒤 목록으로 돌아가면 늘어난 개수가 보인다", async ({ page }) => {
    await setupNoticeApiMocks(page);
    await openNoticeFromList(page);
    await likeButton(page).click();
    await expect(page.getByText("공지사항 좋아요를 등록했어요")).toBeVisible();
    await page.goBack();

    await expect(
      noticeLink(page).getByText(String(NOTICE.likeCount + 1), { exact: true })
    ).toBeVisible();
  });

  test("관리자가 삭제하면 성공 토스트가 보이고, 이동한 목록에서 사라진다", async ({ page }) => {
    const { getMutationCalls } = await setupNoticeApiMocks(page);
    await openNoticeFromList(page);
    await confirmNoticeDelete(page);

    await expect(page.getByText("공지사항이 삭제되었어요")).toBeVisible();
    await expect(page).toHaveURL(/\/notice$/);
    await expect(page.getByText(SECOND_NOTICE.title)).toBeVisible();
    await expect(noticeLink(page)).toHaveCount(0);
    expect(getMutationCalls()).toEqual(["DELETE /api/admin/notices/1"]);
  });

  test("삭제가 실패하면 안내 토스트가 보이고 상세 화면에 머문다", async ({ page }) => {
    await setupNoticeApiMocks(page, { failMutations: true });
    await openNotice(page);
    await confirmNoticeDelete(page);

    await expect(page.getByText("공지사항 삭제에 실패했어요")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/notice/${NOTICE_ID}$`));
  });
});
