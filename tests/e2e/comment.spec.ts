import { test, expect, Locator, Page, Request } from "@playwright/test";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { MOCK_COMMENT_ITEM_DATA } from "@/mock/data/comment.data";
import { MOCK_PREFERRED_LANGUAGE_RESPONSE } from "@/mock/data/mypage.data";
import { MOCK_POST_DEFAULT_DETAIL } from "@/mock/data/posts.data";

const GOTO_OPTS = { waitUntil: "domcontentloaded" as const, timeout: 90_000 };

const POST_ID = 1;
const FIRST_COMMENT = "역 안내소에 문의해 보세요.";
const SECOND_COMMENT = "비슷한 물건을 봤어요.";
const THIRD_COMMENT = "두 번째 페이지의 댓글이에요.";
const REPLY = "안내소에 전화해 볼게요.";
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
  isLike: boolean;
}

interface CommentApiMockOptions {
  /** 등록, 삭제, 좋아요 요청을 모두 500으로 실패시킬지 여부 */
  failMutations?: boolean;
  /** 댓글 목록 한 페이지의 개수 */
  pageSize?: number;
}

/**
 * 댓글 API를 가짜 응답으로 처리합니다.
 * 등록, 삭제, 좋아요가 성공하면 서버 데이터가 바뀌므로, 화면이 목록을 다시 조회해야만 결과가 보입니다.
 * 변경 요청을 기록해 돌려줍니다.
 */
const setupCommentApiMocks = async (
  page: Page,
  { failMutations = false, pageSize = 10 }: CommentApiMockOptions = {}
) => {
  const mutations: Request[] = [];
  let comments: ServerComment[] = [
    { id: 11, content: FIRST_COMMENT, parentId: null, likeCount: 2, isLike: false },
    { id: 12, content: SECOND_COMMENT, parentId: null, likeCount: 0, isLike: false },
    { id: 13, content: THIRD_COMMENT, parentId: null, likeCount: 0, isLike: false },
    { id: 21, content: REPLY, parentId: 11, likeCount: 0, isLike: false },
  ];

  const createPage = (parentId: number | null, pageNumber: number, size: number) => {
    const siblings = comments.filter((comment) => comment.parentId === parentId);
    const end = (pageNumber + 1) * size;
    return ok({
      comments: siblings.slice(pageNumber * size, end).map((comment) => ({
        ...MOCK_COMMENT_ITEM_DATA,
        ...comment,
        depth: parentId === null ? 0 : 1,
        authorResponse: { ...MOCK_COMMENT_ITEM_DATA.authorResponse, profileImage: "" },
        childCommentCount: comments.filter(({ parentId: id }) => id === comment.id).length,
      })),
      hasNext: siblings.length > end,
      nextPage: pageNumber + 1,
      totalCommentCount: siblings.length,
      remainingCount: Math.max(0, siblings.length - end),
    });
  };

  await page.route(
    (url) => url.pathname.startsWith("/api/comments/"),
    (route) => {
      const request = route.request();
      const method = request.method();
      const { pathname, searchParams } = new URL(request.url());
      const pageNumber = Number(searchParams.get("page"));

      if (method === "GET") {
        const replies = pathname.match(/^\/api\/comments\/(\d+)\/replies$/);
        return route.fulfill({
          json: replies
            ? createPage(Number(replies[1]), pageNumber, Number(searchParams.get("size")))
            : createPage(null, pageNumber, pageSize),
        });
      }

      mutations.push(request);
      if (failMutations) return route.fulfill(FAIL_RESPONSE);

      if (pathname === `/api/comments/posts/${POST_ID}`) {
        const parentId = request.postData()?.match(/"parentId":(\d+)/)?.[1];
        comments.push({
          id: 100,
          content: NEW_CONTENT,
          parentId: parentId ? Number(parentId) : null,
          likeCount: 0,
          isLike: false,
        });
        return route.fulfill({ json: ok(null) });
      }

      const id = Number(pathname.split("/")[3]);
      if (pathname.endsWith("/likes")) {
        const isLike = method === "POST";
        comments = comments.map((comment) =>
          comment.id === id
            ? { ...comment, isLike, likeCount: comment.likeCount + (isLike ? 1 : -1) }
            : comment
        );
      } else {
        comments = comments.filter((comment) => comment.id !== id);
      }
      return route.fulfill({ json: ok(null) });
    }
  );

  return { mutations };
};

const toCalls = (requests: Request[]) =>
  requests.map((request) => `${request.method()} ${new URL(request.url()).pathname}`);

const setupPostMocks = async (page: Page) => {
  await page.route(
    (url) => url.pathname.startsWith("/api/posts/"),
    (route) => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({
        json: path.endsWith("/similar")
          ? ok([])
          : ok({ ...MOCK_POST_DEFAULT_DETAIL.result, id: POST_ID }),
      });
    }
  );
  await page.route("**/api/users/me/preferred-language", (route) =>
    route.fulfill({ json: MOCK_PREFERRED_LANGUAGE_RESPONSE })
  );
  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
};

/** 내용으로 댓글 하나를 찾습니다. 답글은 부모 댓글 안에 그려지므로 가장 안쪽 항목을 고릅니다. */
const getComment = (page: Page, content: string) =>
  page.getByRole("listitem").filter({ hasText: content }).last();

/** 댓글 목록은 게시글을 조회한 뒤 브라우저에서 그려지므로, 댓글이 보이면 바로 누를 수 있습니다. */
const openPost = async (page: Page) => {
  await page.goto(`/list/${POST_ID}`, GOTO_OPTS);
  await expect(page.getByText(FIRST_COMMENT)).toBeVisible({ timeout: 30_000 });
};

const deleteComment = async (comment: Locator) => {
  await comment.getByRole("button", { name: "댓글 메뉴 열기" }).first().click();
  await comment.getByRole("button", { name: "댓글 삭제하기" }).click();
};

test.describe("게시글 댓글", () => {
  test.beforeEach(async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupProtectedSessionMocks(page);
    await setupPostMocks(page);
  });

  test("댓글을 등록하면 성공 토스트와 새 댓글이 보이고 입력창이 비워진다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    const input = page.getByPlaceholder("메시지 보내기");
    await input.fill(NEW_CONTENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("댓글이 등록되었어요")).toBeVisible();
    await expect(getComment(page, NEW_CONTENT)).toBeVisible();
    await expect(page.getByRole("heading", { name: "댓글 4" })).toBeVisible();
    await expect(input).toHaveValue("");
    expect(toCalls(mutations)).toEqual([`POST /api/comments/posts/${POST_ID}`]);
    expect(mutations[0].postData()).toContain(
      JSON.stringify({ content: NEW_CONTENT, parentId: null })
    );
  });

  test("댓글 등록이 실패하면 실패 토스트가 보이고 입력한 내용이 남는다", async ({ page }) => {
    await setupCommentApiMocks(page, { failMutations: true });
    await openPost(page);

    const input = page.getByPlaceholder("메시지 보내기");
    await input.fill(NEW_CONTENT);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    await expect(page.getByText("댓글 등록에 실패했어요")).toBeVisible();
    await expect(input).toHaveValue(NEW_CONTENT);
    await expect(page.getByRole("heading", { name: "댓글 3" })).toBeVisible();
  });

  test("댓글 더 보기를 누르면 다음 페이지가 이어서 보인다", async ({ page }) => {
    await setupCommentApiMocks(page, { pageSize: 2 });
    await openPost(page);
    await expect(page.getByText(THIRD_COMMENT)).toBeHidden();

    await page.getByRole("button", { name: "댓글 더 보기" }).click();

    await expect(page.getByText(THIRD_COMMENT)).toBeVisible();
    await expect(page.getByText(FIRST_COMMENT)).toBeVisible();
    await expect(page.getByRole("button", { name: "댓글 더 보기" })).toBeHidden();
  });

  test("답글을 등록하면 답글 목록이 열리고 답글 개수가 늘어난다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    const comment = getComment(page, SECOND_COMMENT);
    await comment.getByRole("button", { name: "답글 작성" }).click();
    await comment.getByPlaceholder("답글 작성란").fill(NEW_CONTENT);
    await comment.getByRole("button", { name: "댓글 등록" }).click();

    await expect(page.getByText("댓글이 등록되었어요")).toBeVisible();
    await expect(comment.getByText(NEW_CONTENT)).toBeVisible();
    await expect(comment.getByRole("button", { name: "답글 1개" })).toBeVisible();
    await expect(comment.getByPlaceholder("답글 작성란")).toBeHidden();
    expect(toCalls(mutations)).toEqual([`POST /api/comments/posts/${POST_ID}`]);
    expect(mutations[0].postData()).toContain(
      JSON.stringify({ content: NEW_CONTENT, parentId: 12 })
    );
  });

  test("답글이 열린 댓글에 답글을 등록하면 열린 목록에 새 답글이 보인다", async ({ page }) => {
    await setupCommentApiMocks(page);
    await openPost(page);

    const comment = page.getByRole("listitem").filter({ hasText: FIRST_COMMENT });
    await comment.getByRole("button", { name: "답글 1개" }).click();
    await expect(comment.getByText(REPLY)).toBeVisible();
    await comment.getByRole("button", { name: "답글 작성" }).first().click();
    await comment.getByPlaceholder("답글 작성란").fill(NEW_CONTENT);
    await comment.getByRole("button", { name: "댓글 등록" }).click();

    await expect(comment.getByText(NEW_CONTENT)).toBeVisible();
    await expect(comment.getByText(REPLY)).toBeVisible();
  });

  test("좋아요를 누르고 다시 누르면 개수가 늘었다가 돌아온다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    const comment = getComment(page, FIRST_COMMENT);
    await comment.getByRole("button", { name: "좋아요", exact: true }).click();
    const unlikeButton = comment.getByRole("button", { name: "좋아요 취소" });
    await expect(unlikeButton).toHaveText("좋아요 3");

    await unlikeButton.click();
    await expect(comment.getByRole("button", { name: "좋아요", exact: true })).toHaveText(
      "좋아요 2"
    );
    expect(toCalls(mutations)).toEqual([
      "POST /api/comments/11/likes",
      "DELETE /api/comments/11/likes",
    ]);
  });

  test("답글에 좋아요를 누르면 답글의 개수가 늘어난다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    await page.getByRole("button", { name: "답글 1개" }).click();
    const reply = getComment(page, REPLY);
    await reply.getByRole("button", { name: "좋아요", exact: true }).click();

    await expect(reply.getByRole("button", { name: "좋아요 취소" })).toHaveText("좋아요 1");
    expect(toCalls(mutations)).toEqual(["POST /api/comments/21/likes"]);
  });

  test("좋아요가 실패하면 원래 개수로 남는다", async ({ page }) => {
    await setupCommentApiMocks(page, { failMutations: true });
    await openPost(page);

    const likeButton = getComment(page, FIRST_COMMENT).getByRole("button", {
      name: "좋아요",
      exact: true,
    });
    const refetched = page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === `/api/comments/posts/${POST_ID}`
    );
    await likeButton.click();
    await refetched;

    await expect(likeButton).toHaveText("좋아요 2");
  });

  test("댓글을 삭제하면 성공 토스트가 보이고 목록에서 사라진다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    await deleteComment(getComment(page, SECOND_COMMENT));

    await expect(page.getByText("댓글 삭제가 완료되었어요")).toBeVisible();
    await expect(page.getByText(SECOND_COMMENT)).toBeHidden();
    await expect(page.getByRole("heading", { name: "댓글 2" })).toBeVisible();
    expect(toCalls(mutations)).toEqual(["DELETE /api/comments/12"]);
  });

  test("답글을 삭제하면 답글 목록에서 사라진다", async ({ page }) => {
    const { mutations } = await setupCommentApiMocks(page);
    await openPost(page);

    await page.getByRole("button", { name: "답글 1개" }).click();
    await deleteComment(getComment(page, REPLY));

    await expect(page.getByText("댓글 삭제가 완료되었어요")).toBeVisible();
    await expect(page.getByText(REPLY)).toBeHidden();
    await expect(page.getByText(FIRST_COMMENT)).toBeVisible();
    expect(toCalls(mutations)).toEqual(["DELETE /api/comments/21"]);
  });
});
