import { test, expect, Page, Request } from "@playwright/test";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import {
  E2E_INQUIRY_ANSWERED_ID,
  E2E_INQUIRY_RECEIVED_ID,
  MOCK_INQUIRIES_ME_ITEMS,
  createMockGetUserInquiryByIdResponse,
  createMockInquiriesMeResponse,
  createMockInquiryComment,
} from "@/mock/data/inquiry.data";

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

const [RECEIVED_ITEM, ANSWERED_ITEM] = MOCK_INQUIRIES_ME_ITEMS;
const ADMIN_ANSWER = "E2E 관리자 답변입니다.";
const NEW_COMMENT = "E2E 추가 문의 댓글입니다.";

interface InquiryApiMockOptions {
  /** 댓글 등록 요청을 실패(400)로 응답할지 여부 */
  failComment?: boolean;
}

/**
 * 내 문의 목록, 상세, 댓글 등록 API를 가짜 응답으로 처리합니다.
 * 상세 응답의 댓글은 등록 요청이 성공할 때마다 늘어나므로, 화면이 다시 조회해야만 새 댓글이 보입니다.
 * 테스트에서 요청 내용을 확인할 수 있도록 받은 요청을 기록해 돌려줍니다.
 */
const setupInquiryApiMocks = async (
  page: Page,
  { failComment = false }: InquiryApiMockOptions = {}
) => {
  const listRequests: URL[] = [];
  const detailRequests: number[] = [];
  const commentRequests: Request[] = [];
  const comments = [createMockInquiryComment(1, ADMIN_ANSWER, true)];

  await page.route(
    (url) => /\/api\/inquiries(\/|$)/.test(url.pathname),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/\/$/, "");
      const method = request.method();

      if (path === "/api/inquiries/me" && method === "GET") {
        listRequests.push(url);
        const status = url.searchParams.get("status");
        const content = status
          ? MOCK_INQUIRIES_ME_ITEMS.filter((item) => item.status === status)
          : MOCK_INQUIRIES_ME_ITEMS;
        await route.fulfill({ json: createMockInquiriesMeResponse(content) });
        return;
      }

      const commentMatch = path.match(/^\/api\/inquiries\/(\d+)\/comments$/);
      if (commentMatch && method === "POST") {
        commentRequests.push(request);
        if (failComment) {
          await route.fulfill({
            status: 400,
            json: { isSuccess: false, code: "COMMON400", message: "잘못된 요청", result: null },
          });
          return;
        }
        comments.push(createMockInquiryComment(comments.length + 1, NEW_COMMENT));
        const id = Number(commentMatch[1]);
        await route.fulfill({ json: createDetailResponse(id, comments) });
        return;
      }

      const detailMatch = path.match(/^\/api\/inquiries\/(\d+)$/);
      if (detailMatch && method === "GET") {
        const id = Number(detailMatch[1]);
        detailRequests.push(id);
        await route.fulfill({ json: createDetailResponse(id, comments) });
        return;
      }

      await route.continue();
    }
  );

  return { listRequests, detailRequests, commentRequests };
};

/** 목록 항목의 제목과 본문을 그대로 쓰는 상세 응답을 만듭니다. */
const createDetailResponse = (
  inquiryId: number,
  comments: ReturnType<typeof createMockInquiryComment>[]
) => {
  const item =
    MOCK_INQUIRIES_ME_ITEMS.find((inquiry) => inquiry.inquiryId === inquiryId) ?? ANSWERED_ITEM;
  const response = createMockGetUserInquiryByIdResponse(inquiryId, item.title, item.content);
  return {
    ...response,
    result: { ...response.result, status: item.status, comments: [...comments] },
  };
};

test.describe("내 문의 내역 (/mypage/inquiries)", () => {
  test.beforeEach(async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    page.setDefaultNavigationTimeout(90_000);
    await setupProtectedSessionMocks(page);
    await addRefreshCookie(context, baseURL);
  });

  test("목록이 보이고 상태 필터를 고르면 그 상태로 다시 조회한다", async ({ page }) => {
    const { listRequests } = await setupInquiryApiMocks(page);
    await page.goto("/mypage/inquiries", GOTO_OPTS);

    await expect(page.getByRole("heading", { level: 3, name: RECEIVED_ITEM.title })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { level: 3, name: ANSWERED_ITEM.title })).toBeVisible();
    expect(listRequests[0].searchParams.get("status")).toBeNull();

    await page.getByRole("button", { name: "필터" }).click();
    await page.getByRole("button", { name: "답변 완료" }).click();

    await expect(page).toHaveURL(/inquiryStatus=answered/i);
    await expect(page.getByRole("heading", { level: 3, name: RECEIVED_ITEM.title })).toBeHidden();
    await expect(page.getByRole("heading", { level: 3, name: ANSWERED_ITEM.title })).toBeVisible();
    expect(listRequests.at(-1)?.searchParams.get("status")).toBe("ANSWERED");
  });

  test("목록에서 문의를 누르면 상세 내용과 관리자 답변이 보인다", async ({ page }) => {
    const { detailRequests } = await setupInquiryApiMocks(page);
    await page.goto("/mypage/inquiries", GOTO_OPTS);

    await page
      .getByRole("link", { name: `${ANSWERED_ITEM.title} 문의 상세 내용 보기` })
      .click({ timeout: 30_000 });

    await expect(page).toHaveURL(new RegExp(`/mypage/inquiries/${E2E_INQUIRY_ANSWERED_ID}`), {
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { level: 2, name: ANSWERED_ITEM.title })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(ANSWERED_ITEM.content)).toBeVisible();
    await expect(page.getByText(ADMIN_ANSWER)).toBeVisible();
    expect(detailRequests).toContain(E2E_INQUIRY_ANSWERED_ID);
  });

  test("댓글을 등록하면 성공 토스트가 보이고 새 댓글이 바로 보인다", async ({ page }) => {
    const { detailRequests, commentRequests } = await setupInquiryApiMocks(page);
    await page.goto(`/mypage/inquiries/${E2E_INQUIRY_RECEIVED_ID}`, GOTO_OPTS);

    await expect(page.getByRole("heading", { level: 2, name: RECEIVED_ITEM.title })).toBeVisible({
      timeout: 30_000,
    });
    const detailCountBeforeSubmit = detailRequests.length;

    const commentInput = page.getByPlaceholder("메시지 보내기");
    await commentInput.fill(NEW_COMMENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("문의 댓글 작성에 성공했어요")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(NEW_COMMENT)).toBeVisible({ timeout: 15_000 });
    await expect(commentInput).toHaveValue("");

    expect(commentRequests).toHaveLength(1);
    expect(new URL(commentRequests[0].url()).pathname).toBe(
      `/api/inquiries/${E2E_INQUIRY_RECEIVED_ID}/comments`
    );
    expect(commentRequests[0].postData()).toContain(NEW_COMMENT);
    expect(detailRequests.length).toBeGreaterThan(detailCountBeforeSubmit);
  });

  test("댓글 등록이 실패하면 실패 토스트가 보이고 댓글은 추가되지 않는다", async ({ page }) => {
    const { commentRequests } = await setupInquiryApiMocks(page, { failComment: true });
    await page.goto(`/mypage/inquiries/${E2E_INQUIRY_RECEIVED_ID}`, GOTO_OPTS);

    await expect(page.getByRole("heading", { level: 2, name: RECEIVED_ITEM.title })).toBeVisible({
      timeout: 30_000,
    });

    await page.getByPlaceholder("메시지 보내기").fill(NEW_COMMENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("문의 댓글 작성에 실패했어요")).toBeVisible({ timeout: 15_000 });
    expect(commentRequests).toHaveLength(1);
    await expect(page.getByRole("listitem").filter({ hasText: NEW_COMMENT })).toHaveCount(0);
  });
});
