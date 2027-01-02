import { test, expect, Page, Request } from "@playwright/test";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { MOCK_CHAT_ROOM_FOUND } from "@/mock/data/chat.data";
import {
  MOCK_REVIEW_DETAIL,
  MOCK_REVIEW_LIST_ITEM,
  MOCK_REVIEW_LIST_ITEM_SECOND,
  createMockReviewListResponse,
} from "@/mock/data/review.data";

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

const ROOM_ID = MOCK_CHAT_ROOM_FOUND.roomId;
const REVIEW_CONTENT = "E2E 후기 내용입니다.";

interface ReviewApiMockOptions {
  /** 후기 숨기기 요청을 실패(400)로 응답할지 여부 */
  failHide?: boolean;
  /** 후기 등록 요청을 실패시킬 때의 상태 코드와 오류 코드 */
  createError?: { status: number; code: string };
}

/**
 * 후기 목록, 상세, 숨기기, 등록 API와 후기 작성에 필요한 채팅방 상세 API를 가짜 응답으로 처리합니다.
 * 숨긴 후기는 다음 목록 응답에서 빠지고, 등록에 성공하면 채팅방의 작성 가능 여부가 false로 바뀝니다.
 * 테스트에서 요청 내용을 확인할 수 있도록 받은 요청을 기록해 돌려줍니다.
 */
const setupReviewApiMocks = async (
  page: Page,
  { failHide = false, createError }: ReviewApiMockOptions = {}
) => {
  const listRequests: URL[] = [];
  const hideRequests: string[] = [];
  const createRequests: Request[] = [];
  const chatRoomRequests: string[] = [];
  let receivedReviews = [MOCK_REVIEW_LIST_ITEM, MOCK_REVIEW_LIST_ITEM_SECOND];
  let canWriteReview = true;

  const errorBody = (code: string) => ({ isSuccess: false, code, message: "오류", result: null });

  await page.route(
    (url) => url.pathname === "/api/users/me/reviews",
    async (route) => {
      const url = new URL(route.request().url());
      listRequests.push(url);
      const reviews = url.searchParams.get("type") === "RECEIVED" ? receivedReviews : [];
      await route.fulfill({ json: createMockReviewListResponse(reviews) });
    }
  );

  await page.route(
    (url) => /^\/api\/reviews(\/|$)/.test(url.pathname),
    async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;

      if (path === "/api/reviews" && request.method() === "POST") {
        createRequests.push(request);
        if (createError) {
          await route.fulfill({ status: createError.status, json: errorBody(createError.code) });
          return;
        }
        canWriteReview = false;
        await route.fulfill({
          json: { isSuccess: true, code: "200", message: "OK", result: { reviewId: 1 } },
        });
        return;
      }

      const hideMatch = path.match(/^\/api\/reviews\/(\d+)\/hide$/);
      if (hideMatch && request.method() === "POST") {
        hideRequests.push(path);
        if (failHide) {
          await route.fulfill({ status: 400, json: errorBody("COMMON400") });
          return;
        }
        receivedReviews = receivedReviews.filter(
          (review) => review.reviewId !== Number(hideMatch[1])
        );
        await route.fulfill({
          json: { isSuccess: true, code: "200", message: "OK", result: null },
        });
        return;
      }

      await route.fulfill({
        json: { isSuccess: true, code: "200", message: "OK", result: MOCK_REVIEW_DETAIL },
      });
    }
  );

  await page.route(
    (url) => url.pathname === `/api/chats/${ROOM_ID}`,
    async (route) => {
      chatRoomRequests.push(route.request().url());
      await route.fulfill({
        json: {
          isSuccess: true,
          code: "200",
          message: "OK",
          result: {
            ...MOCK_CHAT_ROOM_FOUND,
            findCompletion: { ...MOCK_CHAT_ROOM_FOUND.findCompletion, canWriteReview },
          },
        },
      });
    }
  );

  return { listRequests, hideRequests, createRequests, chatRoomRequests };
};

/** 첫 번째 후기의 더보기 메뉴에서 후기 숨기기를 누릅니다. */
const hideFirstReview = async (page: Page) => {
  const card = page.getByRole("listitem").filter({ hasText: MOCK_REVIEW_LIST_ITEM.content! });
  await card.getByRole("button", { name: "후기 더보기 메뉴 열기" }).click({ timeout: 30_000 });
  await card.getByRole("button", { name: "후기 숨기기" }).click();
};

/** 후기 작성 화면에서 필수 항목과 내용을 채우고 등록 버튼을 누릅니다. */
const submitReview = async (page: Page) => {
  await page.goto(`/write/review/${ROOM_ID}`, GOTO_OPTS);
  const feeling = page.getByRole("radio", { name: "감사" });
  await expect(feeling).toBeVisible({ timeout: 30_000 });
  // 하이드레이션 전에 누른 클릭은 무시되므로, 선택이 적용될 때까지 다시 누른다.
  await expect(async () => {
    await feeling.click();
    await expect(feeling).toBeChecked({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.getByText("친절하고 따뜻하게 대해주셨어요.").click();
  await page.getByPlaceholder("어떤 점이 고마웠는지 알려주세요. (최대 300자)").fill(REVIEW_CONTENT);
  await page.getByRole("button", { name: "후기 남기기" }).click({ timeout: 15_000 });
};

test.describe("찾길 후기", () => {
  test.beforeEach(async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    page.setDefaultNavigationTimeout(90_000);
    await setupProtectedSessionMocks(page);
    await addRefreshCookie(context, baseURL);
  });

  test("후기를 숨기면 성공 토스트가 보이고 목록에서 사라지며 목록을 다시 조회한다", async ({
    page,
  }) => {
    const { listRequests, hideRequests } = await setupReviewApiMocks(page);
    await page.goto("/mypage/reviews", GOTO_OPTS);
    await expect(page.getByText(MOCK_REVIEW_LIST_ITEM.content!)).toBeVisible({ timeout: 30_000 });
    const listCountBeforeHide = listRequests.length;

    await hideFirstReview(page);

    await expect(page.getByText("후기를 숨겼어요")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(MOCK_REVIEW_LIST_ITEM.content!)).toBeHidden();
    await expect(page.getByText(MOCK_REVIEW_LIST_ITEM_SECOND.content!)).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "후기 1", exact: true })
    ).toBeVisible();

    expect(hideRequests).toEqual([`/api/reviews/${MOCK_REVIEW_LIST_ITEM.reviewId}/hide`]);
    expect(listRequests.length).toBeGreaterThan(listCountBeforeHide);
  });

  test("후기 숨기기가 실패하면 실패 토스트가 보이고 후기가 그대로 남는다", async ({ page }) => {
    const { hideRequests } = await setupReviewApiMocks(page, { failHide: true });
    await page.goto("/mypage/reviews", GOTO_OPTS);

    await hideFirstReview(page);

    await expect(page.getByText("후기를 숨기지 못했어요")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(MOCK_REVIEW_LIST_ITEM.content!)).toBeVisible();
    expect(hideRequests).toHaveLength(1);
  });

  test("후기를 등록하면 완료 모달이 보이고 채팅방을 다시 조회하며 보낸 후기로 이동한다", async ({
    page,
  }) => {
    const { createRequests, chatRoomRequests, listRequests } = await setupReviewApiMocks(page);
    await submitReview(page);

    await expect(page.getByText("소중한 후기, 잘 전달됐어요.")).toBeVisible({ timeout: 15_000 });
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0].postDataJSON()).toEqual({
      findCompletionId: MOCK_CHAT_ROOM_FOUND.findCompletion?.findCompletionId,
      emotion: "GRATEFUL",
      helpTypes: ["KIND_AND_WARM"],
      content: REVIEW_CONTENT,
    });
    await expect.poll(() => chatRoomRequests.length).toBeGreaterThan(1);

    await page.getByRole("button", { name: "보낸 후기 보기" }).click();
    await expect(page).toHaveURL(/\/mypage\/reviews\?tab=sent/, { timeout: 30_000 });
    await expect.poll(() => listRequests.at(-1)?.searchParams.get("type")).toBe("SENT");
  });

  test("이미 작성한 후기면 안내 토스트가 보이고 완료 모달은 뜨지 않는다", async ({ page }) => {
    await setupReviewApiMocks(page, {
      createError: { status: 409, code: "REVIEW409-ALREADY_WRITTEN" },
    });
    await submitReview(page);

    await expect(page.getByText("이미 후기를 작성했어요")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("소중한 후기, 잘 전달됐어요.")).toBeHidden();
  });

  test("후기 등록이 실패하면 실패 토스트가 보이고 완료 모달은 뜨지 않는다", async ({ page }) => {
    await setupReviewApiMocks(page, { createError: { status: 400, code: "COMMON400" } });
    await submitReview(page);

    await expect(page.getByText("후기 등록에 실패했어요")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("소중한 후기, 잘 전달됐어요.")).toBeHidden();
  });

  test("후기 상세에서 편지 내용이 보인다", async ({ page }) => {
    await setupReviewApiMocks(page);
    await page.goto(`/mypage/reviews/${MOCK_REVIEW_DETAIL.reviewId}`, GOTO_OPTS);

    await expect(page.getByText(MOCK_REVIEW_DETAIL.content!)).toBeVisible({ timeout: 30_000 });
  });
});
