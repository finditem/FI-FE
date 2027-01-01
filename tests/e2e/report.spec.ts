import { test, expect, Page, Request } from "@playwright/test";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { MOCK_PREFERRED_LANGUAGE_RESPONSE } from "@/mock/data/mypage.data";
import { MOCK_POST_DEFAULT_DETAIL } from "@/mock/data/posts.data";
import {
  MOCK_BLOCK_USER_LIST,
  MOCK_REPORT_DETAIL,
  MOCK_REPORT_LIST,
} from "@/mock/data/report.data";

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

const POST_ID = 1;
const WRITER_ID = 2;
const POST_DETAIL = {
  ...MOCK_POST_DEFAULT_DETAIL.result,
  id: POST_ID,
  postUserInformation: {
    ...MOCK_POST_DEFAULT_DETAIL.result.postUserInformation,
    userId: WRITER_ID,
  },
};
const REPORT_REASON = "분실물과 무관한 홍보성 게시글이에요.";

const ok = (result: unknown) => ({ isSuccess: true, code: "200", message: "OK", result });
const fail = (status: number) => ({
  status,
  json: { isSuccess: false, code: `COMMON${status}`, message: "오류", result: null },
});

interface ReportApiMockOptions {
  /** 신고 요청을 실패시킬 때의 상태 코드 */
  reportError?: number;
  /** 차단 요청을 실패시킬 때의 상태 코드 */
  blockError?: number;
}

/**
 * 신고, 차단, 내 신고 내역 API를 가짜 응답으로 처리합니다.
 * 차단을 해제한 유저는 다음 목록 응답에서 빠집니다. 받은 요청을 기록해 돌려줍니다.
 */
const setupReportApiMocks = async (
  page: Page,
  { reportError, blockError }: ReportApiMockOptions = {}
) => {
  const reportRequests: Request[] = [];
  const blockRequests: string[] = [];
  const blockListRequests: URL[] = [];
  const myReportsRequests: URL[] = [];
  let blockedUsers = MOCK_BLOCK_USER_LIST;

  await page.route(
    (url) => /^\/api\/reports(\/|$)/.test(url.pathname),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const call = `${request.method()} ${url.pathname}`;

      if (call === "POST /api/reports") {
        reportRequests.push(request);
        return route.fulfill(reportError ? fail(reportError) : { json: ok(null) });
      }
      if (call === "GET /api/reports/block") {
        blockListRequests.push(url);
        return route.fulfill({
          json: ok({ content: blockedUsers, nextCursor: null, hasNext: false }),
        });
      }
      if (call === "GET /api/reports/me") {
        myReportsRequests.push(url);
        const status = url.searchParams.get("status");
        const content = MOCK_REPORT_LIST.filter((item) => !status || item.status === status);
        return route.fulfill({ json: ok({ content, nextCursor: null, hasNext: false }) });
      }

      const blockMatch = url.pathname.match(/^\/api\/reports\/(\d+)\/block$/);
      if (blockMatch) {
        blockRequests.push(call);
        if (blockError) return route.fulfill(fail(blockError));
        if (request.method() === "DELETE") {
          blockedUsers = blockedUsers.filter((user) => user.userId !== Number(blockMatch[1]));
        }
        return route.fulfill({ json: ok(null) });
      }

      return route.fulfill({ json: ok(MOCK_REPORT_DETAIL) });
    }
  );

  return { reportRequests, blockRequests, blockListRequests, myReportsRequests };
};

/** 다른 사람이 쓴 게시글 상세와 이동 후 보이는 게시글 목록 API를 가짜 응답으로 처리합니다. */
const setupPostMocks = async (page: Page) => {
  await page.route(
    (url) => url.pathname.startsWith("/api/posts/"),
    (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === `/api/posts/${POST_ID}`) return route.fulfill({ json: ok(POST_DETAIL) });
      if (path.endsWith("/similar")) return route.fulfill({ json: ok([]) });
      return route.fulfill({ json: ok({ hasNext: false, nextCursor: null, postList: [] }) });
    }
  );
  await page.route(`**/api/comments/posts/${POST_ID}**`, (route) =>
    route.fulfill({
      json: ok({
        comments: [],
        hasNext: false,
        nextPage: 0,
        totalCommentCount: 0,
        remainingCount: 0,
      }),
    })
  );
  await page.route("**/api/users/me/preferred-language", (route) =>
    route.fulfill({ json: MOCK_PREFERRED_LANGUAGE_RESPONSE })
  );
  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
};

/** 게시글 상세의 더보기 메뉴를 엽니다. 하이드레이션 전에 누른 클릭은 무시되므로 열릴 때까지 다시 누릅니다. */
const openPostMenu = async (page: Page) => {
  await page.goto(`/list/${POST_ID}`, GOTO_OPTS);
  const menuButton = page.getByTestId("post-detail-menu-button");
  await expect(menuButton).toBeVisible({ timeout: 30_000 });
  await expect(async () => {
    if (!(await page.getByTestId("post-report-button").isVisible())) await menuButton.click();
    await expect(page.getByTestId("post-report-button")).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
};

const submitButton = (page: Page) => page.getByRole("button", { name: "차단 및 신고하기" });

/** 게시글 신고 화면에서 사유와 내용을 채우고 제출합니다. */
const submitReport = async (page: Page) => {
  await openPostMenu(page);
  await page.getByTestId("post-report-button").click();
  await page.getByRole("button", { name: "신고 사유 선택" }).click();
  await page.getByText(REPORT_REASON).click();
  await page.getByRole("button", { name: "선택하기" }).click();
  await page.getByPlaceholder("신고 사유를 입력해주세요. (최대 300자)").fill("홍보 글입니다.");
  await submitButton(page).click({ timeout: 15_000 });
};

/** 게시글 작성자 차단을 확인 모달까지 진행합니다. */
const confirmBlock = async (page: Page) => {
  await openPostMenu(page);
  await page.getByTestId("post-block-button").click();
  await page.getByRole("button", { name: "차단하기", exact: true }).click();
};

test.describe("신고와 차단", () => {
  test.beforeEach(async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupProtectedSessionMocks(page);
    await setupPostMocks(page);
  });

  test("게시글을 신고하면 성공 토스트가 보이고 신고 화면이 닫힌다", async ({ page }) => {
    const { reportRequests } = await setupReportApiMocks(page);
    await submitReport(page);

    await expect(page.getByText("신고가 접수되었어요")).toBeVisible();
    await expect(submitButton(page)).toBeHidden();
    expect(reportRequests.map((request) => request.postDataJSON())).toEqual([
      { targetType: "POST", targetId: POST_ID, reason: "홍보 글입니다.", reportType: "SPAM" },
    ]);
  });

  for (const { status, message } of [
    { status: 409, message: "이미 접수된 신고입니다." },
    { status: 500, message: "신고에 실패했습니다." },
  ]) {
    test(`신고가 ${status}로 실패하면 안내 토스트가 보이고 신고 화면이 유지된다`, async ({
      page,
    }) => {
      await setupReportApiMocks(page, { reportError: status });
      await submitReport(page);

      await expect(page.getByText(message)).toBeVisible();
      await expect(submitButton(page)).toBeVisible();
    });
  }

  test("작성자를 차단하면 목록으로 이동하고 스낵바에서 차단 목록으로 갈 수 있다", async ({
    page,
  }) => {
    const { blockRequests } = await setupReportApiMocks(page);
    await confirmBlock(page);

    await expect(page.getByText("유저를 차단했어요")).toBeVisible();
    await expect(page).toHaveURL(/\/list$/);
    expect(blockRequests).toEqual([`POST /api/reports/${WRITER_ID}/block`]);

    await page.getByRole("button", { name: "차단 목록으로 이동" }).click();
    await expect(page).toHaveURL(/\/mypage\/blocked-users$/);
  });

  for (const { status, message } of [
    { status: 400, message: "본인은 차단할 수 없어요" },
    { status: 409, message: "이미 차단한 사용자예요" },
    { status: 500, message: "작성자 차단에 실패했어요" },
  ]) {
    test(`차단이 ${status}로 실패하면 안내 토스트가 보이고 상세 화면에 머문다`, async ({
      page,
    }) => {
      await setupReportApiMocks(page, { blockError: status });
      await confirmBlock(page);

      await expect(page.getByText(message)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`/list/${POST_ID}$`));
    });
  }

  test("차단을 해제하면 목록을 다시 조회해 해당 유저가 사라진다", async ({ page }) => {
    const { blockRequests, blockListRequests } = await setupReportApiMocks(page);
    const [first, second] = MOCK_BLOCK_USER_LIST;

    await page.goto("/mypage/blocked-users", GOTO_OPTS);
    await page
      .getByRole("button", { name: `${first.nickname} 차단 해제` })
      .click({ timeout: 30_000 });

    await expect(page.getByText(first.nickname)).toBeHidden();
    await expect(page.getByText(second.nickname)).toBeVisible();
    expect(blockRequests).toEqual([`DELETE /api/reports/${first.userId}/block`]);
    expect(blockListRequests.length).toBeGreaterThan(1);
    expect(blockListRequests[0].searchParams.get("size")).toBe("10");
  });

  test("내 신고 내역에서 상태로 거르고 상세로 이동해 답변을 본다", async ({ page }) => {
    const { myReportsRequests } = await setupReportApiMocks(page);

    await page.goto("/mypage/reports", GOTO_OPTS);
    await expect(page.getByText("홍보 글을 신고합니다.")).toBeVisible({ timeout: 30_000 });
    expect(myReportsRequests[0].searchParams.has("status")).toBe(false);

    await page.goto("/mypage/reports?reportStatus=resolved", GOTO_OPTS);
    await expect(page.getByText("금전을 요구했습니다.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("홍보 글을 신고합니다.")).toBeHidden();
    expect(myReportsRequests.at(-1)?.searchParams.get("status")).toBe("RESOLVED");

    await page.getByRole("link", { name: "신고 상세 보기" }).click();
    await expect(page).toHaveURL(new RegExp(`/mypage/reports/${MOCK_REPORT_DETAIL.reportId}$`));
    await expect(page.getByText(MOCK_REPORT_DETAIL.adminAnswer)).toBeVisible();
  });
});
