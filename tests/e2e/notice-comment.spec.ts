import { test, expect, Locator, Page, Request } from "@playwright/test";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { MOCK_COMMENT_ITEM_DATA } from "@/mock/data/comment.data";
import {
  MOCK_USERS_ME_NOTICE_HEADER_USER,
  createMockNoticeDetailHeaderResponse,
} from "@/mock/data/notice.data";

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

const NOTICE_ID = 1;
const FIRST_COMMENT = "점검 시간이 언제인가요?";
const SECOND_COMMENT = "안내 감사합니다.";
const THIRD_COMMENT = "두 번째 페이지의 댓글이에요.";
const REPLY = "오전 9시부터예요.";
const NEW_CONTENT = "새로 작성한 내용이에요.";

const ok = (result: unknown) => ({ isSuccess: true, code: "200", message: "OK", result });
const FAIL_RESPONSE = {
  status: 500,
  json: { isSuccess: false, code: "COMMON500", message: "오류", result: null },
};

interface ServerComment {
  id: number;
  content: string;
  parentId: number | null;
  likeCount: number;
  like: boolean;
}

interface NoticeCommentApiMockOptions {
  /** 등록, 삭제, 좋아요 요청을 모두 500으로 실패시킬지 여부 */
  failMutations?: boolean;
  /** 변경 요청이 이 Promise가 끝난 뒤에 응답합니다. */
  mutationGate?: Promise<void>;
  /** 댓글 목록 한 페이지의 개수 */
  pageSize?: number;
}

/**
 * 공지 상세와 공지 댓글 API를 가짜 응답으로 처리합니다.
 * 등록, 삭제, 좋아요가 성공하면 서버 데이터가 바뀌므로, 화면이 목록을 다시 조회해야만 결과가 보입니다.
 * 변경 요청을 기록해 돌려줍니다.
 */
const setupNoticeCommentApiMocks = async (
  page: Page,
  { failMutations, mutationGate, pageSize = 10 }: NoticeCommentApiMockOptions = {}
) => {
  const mutations: Request[] = [];
  let comments: ServerComment[] = [
    { id: 11, content: FIRST_COMMENT, parentId: null, likeCount: 2, like: false },
    { id: 12, content: SECOND_COMMENT, parentId: null, likeCount: 0, like: false },
    { id: 13, content: THIRD_COMMENT, parentId: null, likeCount: 0, like: false },
    { id: 21, content: REPLY, parentId: 11, likeCount: 0, like: false },
  ];

  const toResponse = ({ parentId, ...comment }: ServerComment) => {
    const { isLike: _isLike, ...base } = MOCK_COMMENT_ITEM_DATA;
    return {
      ...base,
      ...comment,
      depth: parentId === null ? 0 : 1,
      authorResponse: { ...base.authorResponse, profileImage: "" },
      childCommentCount: comments.filter(({ parentId: id }) => id === comment.id).length,
    };
  };

  await page.route(
    (url) => url.pathname.startsWith("/api/notices/"),
    async (route) => {
      const request = route.request();
      const method = request.method();
      const { pathname, searchParams } = new URL(request.url());

      if (method === "GET") {
        const replies = pathname.match(/^\/api\/notices\/comments\/(\d+)\/replies$/);
        if (replies) {
          const children = comments.filter(({ parentId }) => parentId === Number(replies[1]));
          return route.fulfill({
            json: ok({
              comments: children.map(toResponse),
              hasNext: false,
              nextPage: 1,
              totalCommentCount: children.length,
              remainingCount: 0,
            }),
          });
        }
        if (pathname === `/api/notices/${NOTICE_ID}/comments`) {
          const roots = comments.filter(({ parentId }) => parentId === null);
          const start = Number(searchParams.get("cursor") ?? 0);
          const end = start + pageSize;
          return route.fulfill({
            json: ok({
              comments: roots.slice(start, end).map(toResponse),
              hasNext: roots.length > end,
              cursor: end,
            }),
          });
        }
        return route.fulfill({ json: createMockNoticeDetailHeaderResponse(NOTICE_ID) });
      }

      mutations.push(request);
      await mutationGate;
      if (failMutations) return route.fulfill(FAIL_RESPONSE);

      if (pathname === `/api/notices/${NOTICE_ID}/comments`) {
        const parentId = request.postData()?.match(/"parentId":(\d+)/)?.[1];
        comments.push({
          id: 100,
          content: NEW_CONTENT,
          parentId: parentId ? Number(parentId) : null,
          likeCount: 0,
          like: false,
        });
        return route.fulfill({ json: ok(null) });
      }

      const id = Number(pathname.split("/")[4]);
      if (pathname.endsWith("/like")) {
        const like = method === "POST";
        comments = comments.map((comment) =>
          comment.id === id
            ? { ...comment, like, likeCount: comment.likeCount + (like ? 1 : -1) }
            : comment
        );
      } else {
        comments = comments.filter((comment) => comment.id !== id);
      }
      return route.fulfill({ json: ok("OK") });
    }
  );

  return {
    mutations,
    getMutationCalls: () =>
      mutations.map((request) => `${request.method()} ${new URL(request.url()).pathname}`),
  };
};

/** 내용으로 댓글 하나를 찾습니다. 답글은 부모 댓글 안에 그려지므로 가장 안쪽 항목을 고릅니다. */
const getComment = (page: Page, content: string) =>
  page.getByRole("listitem").filter({ hasText: content }).last();

const likeButton = (comment: Locator) =>
  comment.getByRole("button", { name: "좋아요", exact: true });
const unlikeButton = (comment: Locator) => comment.getByRole("button", { name: "좋아요 취소" });

/** 댓글 목록은 브라우저에서 조회한 뒤 그려지므로, 댓글이 보이면 바로 누를 수 있습니다. */
const openNotice = async (page: Page) => {
  const usersMe = page.waitForResponse("**/api/users/me");
  await page.goto(`/notice/${NOTICE_ID}`, GOTO_OPTS);
  await expect(page.getByText(FIRST_COMMENT)).toBeVisible({ timeout: 30_000 });
  await usersMe;
};

const deleteComment = async (comment: Locator) => {
  await comment.getByRole("button", { name: "댓글 메뉴 열기" }).first().click();
  await comment.getByRole("button", { name: "댓글 삭제하기" }).click();
};

test.describe("공지사항 댓글", () => {
  test.beforeEach(async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupProtectedSessionMocks(page);
    await page.route("**/api/users/me", (route) =>
      route.fulfill({ json: MOCK_USERS_ME_NOTICE_HEADER_USER })
    );
  });

  test("댓글을 등록하면 성공 토스트와 새 댓글이 보이고 입력창이 비워진다", async ({ page }) => {
    const { mutations, getMutationCalls } = await setupNoticeCommentApiMocks(page);
    await openNotice(page);

    const input = page.getByPlaceholder("메시지 보내기");
    await input.fill(NEW_CONTENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("댓글이 등록되었어요")).toBeVisible();
    await expect(getComment(page, NEW_CONTENT)).toBeVisible();
    await expect(input).toHaveValue("");
    expect(getMutationCalls()).toEqual([`POST /api/notices/${NOTICE_ID}/comments`]);
    expect(mutations[0].postData()).toContain(
      JSON.stringify({ content: NEW_CONTENT, parentId: null })
    );
  });

  test("댓글 등록이 실패하면 실패 토스트가 보이고 입력한 내용이 남는다", async ({ page }) => {
    await setupNoticeCommentApiMocks(page, { failMutations: true });
    await openNotice(page);

    const input = page.getByPlaceholder("메시지 보내기");
    await input.fill(NEW_CONTENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("댓글 등록에 실패했어요")).toBeVisible();
    await expect(input).toHaveValue(NEW_CONTENT);
  });

  test("댓글 더 보기를 누르면 다음 페이지가 이어서 보인다", async ({ page }) => {
    await setupNoticeCommentApiMocks(page, { pageSize: 2 });
    await openNotice(page);
    await expect(page.getByText(THIRD_COMMENT)).toBeHidden();

    await page.getByRole("button", { name: "댓글 더 보기" }).click();

    await expect(page.getByText(THIRD_COMMENT)).toBeVisible();
    await expect(page.getByText(FIRST_COMMENT)).toBeVisible();
    await expect(page.getByRole("button", { name: "댓글 더 보기" })).toBeHidden();
  });

  test("답글을 등록하면 열린 목록에 새 답글이 보이고 답글 개수가 늘어난다", async ({ page }) => {
    const { mutations } = await setupNoticeCommentApiMocks(page);
    await openNotice(page);

    const comment = page.getByRole("listitem").filter({ hasText: FIRST_COMMENT });
    await comment.getByRole("button", { name: "답글 1개" }).click();
    await expect(comment.getByText(REPLY)).toBeVisible();
    await comment.getByRole("button", { name: "답글 작성" }).first().click();
    await comment.getByPlaceholder("답글 작성란").fill(NEW_CONTENT);
    await comment.getByRole("button", { name: "댓글 등록" }).click();

    await expect(page.getByText("댓글이 등록되었어요")).toBeVisible();
    await expect(comment.getByText(NEW_CONTENT)).toBeVisible();
    await expect(comment.getByRole("button", { name: "답글 2개" })).toBeVisible();
    expect(mutations[0].postData()).toContain(
      JSON.stringify({ content: NEW_CONTENT, parentId: 11 })
    );
  });

  test("좋아요를 누르면 응답 전에 개수가 늘고, 다시 누르면 돌아온다", async ({ page }) => {
    let respond = () => {};
    const mutationGate = new Promise<void>((resolve) => (respond = resolve));
    const { getMutationCalls } = await setupNoticeCommentApiMocks(page, { mutationGate });
    await openNotice(page);

    const comment = getComment(page, FIRST_COMMENT);
    await likeButton(comment).click();
    await expect(unlikeButton(comment)).toHaveText("좋아요 3");

    const refetched = page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === `/api/notices/${NOTICE_ID}/comments`
    );
    respond();
    await refetched;
    await expect(unlikeButton(comment)).toHaveText("좋아요 3");

    await unlikeButton(comment).click();
    await expect(likeButton(comment)).toHaveText("좋아요 2");
    expect(getMutationCalls()).toEqual([
      "POST /api/notices/comments/11/like",
      "DELETE /api/notices/comments/11/like",
    ]);
  });

  test("답글에 좋아요를 누르면 응답 전에 답글의 개수가 늘어난다", async ({ page }) => {
    const { getMutationCalls } = await setupNoticeCommentApiMocks(page, {
      mutationGate: new Promise(() => {}),
    });
    await openNotice(page);

    await page.getByRole("button", { name: "답글 1개" }).click();
    const reply = getComment(page, REPLY);
    await likeButton(reply).click();

    await expect(unlikeButton(reply)).toHaveText("좋아요 1");
    expect(getMutationCalls()).toEqual(["POST /api/notices/comments/21/like"]);
  });

  test("좋아요가 실패하면 안내 토스트가 보이고 원래 개수로 돌아온다", async ({ page }) => {
    await setupNoticeCommentApiMocks(page, { failMutations: true });
    await openNotice(page);

    const comment = getComment(page, FIRST_COMMENT);
    await likeButton(comment).click();

    await expect(page.getByText("댓글 좋아요 등록에 실패했어요")).toBeVisible();
    await expect(likeButton(comment)).toHaveText("좋아요 2");
  });

  test("댓글을 삭제하면 성공 토스트가 보이고 목록에서 사라진다", async ({ page }) => {
    const { getMutationCalls } = await setupNoticeCommentApiMocks(page);
    await openNotice(page);

    await deleteComment(getComment(page, SECOND_COMMENT));

    await expect(page.getByText("댓글 삭제가 완료되었어요")).toBeVisible();
    await expect(page.getByText(SECOND_COMMENT)).toBeHidden();
    await expect(page.getByText(FIRST_COMMENT)).toBeVisible();
    expect(getMutationCalls()).toEqual(["DELETE /api/notices/comments/12"]);
  });

  test("답글을 삭제하면 답글이 사라지고 답글 개수가 줄어든다", async ({ page }) => {
    const { getMutationCalls } = await setupNoticeCommentApiMocks(page);
    await openNotice(page);

    await page.getByRole("button", { name: "답글 1개" }).click();
    await deleteComment(getComment(page, REPLY));

    await expect(page.getByText("댓글 삭제가 완료되었어요")).toBeVisible();
    await expect(page.getByText(REPLY)).toBeHidden();
    await expect(page.getByRole("button", { name: "답글 0개" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "답글 1개" })).toHaveCount(0);
    expect(getMutationCalls()).toEqual(["DELETE /api/notices/comments/21"]);
  });
});
