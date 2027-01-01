import { expect, test, type Page } from "@playwright/test";
import {
  MOCK_CHAT_LIST_EMPTY_RESPONSE,
  MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE,
  MOCK_CHAT_MESSAGES,
  MOCK_CHAT_ROOM_LOST,
  MOCK_CHAT_TRANSLATION_USAGE,
} from "@/mock/data/chat.data";
import { MOCK_POST_DEFAULT_DETAIL } from "@/mock/data/posts.data";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { setupChatSocket } from "./utils/chatSocket";

const ROOM_ID = MOCK_CHAT_ROOM_LOST.roomId;
const POST_ID = MOCK_CHAT_ROOM_LOST.postInfo.postId;
const TITLE = MOCK_CHAT_ROOM_LOST.postInfo.title;
const ROOM_PATH = `/api/chats/${ROOM_ID}`;
const ENTER_PATH = `/api/posts/${POST_ID}/chats`;
const LEAVE_PATH = `${ROOM_PATH}/leave`;
const COMPLETE_PATH = `${ROOM_PATH}/find-completion`;
const LIST_PATH = "/api/users/me/chats";
const ROOM_URL = `/chat/${POST_ID}?roomId=${ROOM_ID}`;

const ok = (result: unknown) => ({ isSuccess: true, code: "COMMON200", message: "OK", result });

/** 내가 쓴 분실 게시글의 채팅방입니다. 나가기와 찾기 완료의 응답을 바꿔 가며 확인합니다. */
const setupRoom = async (page: Page) => {
  await setupProtectedSessionMocks(page);
  await setupChatSocket(page);
  const calls: string[] = [];
  const state = { leaveStatus: 200, completeStatus: 200, completeCode: "COMMON200", left: false };
  const responses: Record<string, () => { status?: number; json: unknown }> = {
    [ROOM_PATH]: () => ({ json: ok(MOCK_CHAT_ROOM_LOST) }),
    [ENTER_PATH]: () => ({ json: ok(MOCK_CHAT_ROOM_LOST) }),
    [`${ROOM_PATH}/messages`]: () => ({
      json: ok({ messages: [...MOCK_CHAT_MESSAGES].reverse(), nextCursor: null }),
    }),
    [`${ROOM_PATH}/read`]: () => ({ json: ok(null) }),
    "/api/users/me/chat-translation-usage": () => ({ json: ok(MOCK_CHAT_TRANSLATION_USAGE) }),
    [`/api/posts/${POST_ID}`]: () => ({
      json: ok({
        ...MOCK_POST_DEFAULT_DETAIL.result,
        id: POST_ID,
        postType: "LOST",
        postStatus: "SEARCHING",
        isMine: true,
      }),
    }),
    [LIST_PATH]: () => ({
      json: state.left ? MOCK_CHAT_LIST_EMPTY_RESPONSE : MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE,
    }),
    [LEAVE_PATH]: () => {
      state.left = state.leaveStatus === 200;
      return { status: state.leaveStatus, json: ok(null) };
    },
    [COMPLETE_PATH]: () => ({
      status: state.completeStatus,
      json: { ...ok({ findCompletionId: 1 }), code: state.completeCode },
    }),
  };

  await page.route(
    (url) => url.pathname in responses,
    (route) => {
      const { pathname } = new URL(route.request().url());
      calls.push(`${route.request().method()} ${pathname}`);
      return route.fulfill(responses[pathname]());
    }
  );

  return { state, calls, count: (call: string) => calls.filter((c) => c === call).length };
};

const openRoom = async (page: Page, url = ROOM_URL) => {
  await page.goto(url);
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(MOCK_CHAT_MESSAGES[1].content, { exact: true })).toBeVisible();
};

const chooseMenu = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "채팅방 메뉴 열기 버튼" }).click();
  await page.getByRole("button", { name }).click();
};

test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

test.describe("채팅방 입장", () => {
  test("게시글에서 들어오면 채팅방을 만들어 그 방의 메시지를 보여 준다", async ({ page }) => {
    const server = await setupRoom(page);
    await openRoom(page, `/chat/${POST_ID}`);

    expect(server.count(`POST ${ENTER_PATH}`)).toBe(1);
    expect(server.calls).toContain(`GET ${ROOM_PATH}/messages`);
  });

  test("채팅 목록에서 들어오면 채팅방을 새로 만들지 않는다", async ({ page }) => {
    const server = await setupRoom(page);
    await openRoom(page);

    expect(server.calls).toContain(`GET ${ROOM_PATH}`);
    expect(server.count(`POST ${ENTER_PATH}`)).toBe(0);
  });
});

test.describe("채팅방 나가기", () => {
  test("나가면 채팅 목록으로 이동하고 나간 방이 목록에서 사라진다", async ({ page }) => {
    const server = await setupRoom(page);
    await openRoom(page);

    await chooseMenu(page, "채팅방 나가기");
    await page.getByRole("button", { name: "네, 나갈래요" }).click();

    await expect(page).toHaveURL(/\/chat$/);
    await expect(page.getByText("아직 채팅 내역이 없어요")).toBeVisible();
    expect(server.count(`POST ${LEAVE_PATH}`)).toBe(1);
  });

  test("나가기에 실패하면 실패 안내가 보이고 채팅방에 남는다", async ({ page }) => {
    const server = await setupRoom(page);
    server.state.leaveStatus = 500;
    await openRoom(page);

    await chooseMenu(page, "채팅방 나가기");
    await page.getByRole("button", { name: "네, 나갈래요" }).click();

    await expect(page.getByText("채팅방 나가기에 실패했어요")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/chat/${POST_ID}`));
  });
});

test.describe("분실물 찾기 완료", () => {
  const MODAL_TITLE = "고마운 마음을 후기로 남겨볼까요?";

  test("나중에를 누르면 성공 안내가 보이고 채팅방과 게시글을 다시 조회한다", async ({ page }) => {
    const server = await setupRoom(page);
    await openRoom(page);
    await chooseMenu(page, "분실물 찾기 완료");
    await page.getByRole("button", { name: "나중에" }).click();

    await expect(page.getByText("찾기 완료로 처리했어요")).toBeVisible();
    await expect(page.getByText(MODAL_TITLE)).toBeHidden();
    for (const call of [`GET ${ROOM_PATH}`, `GET /api/posts/${POST_ID}`]) {
      await expect
        .poll(() => server.calls.slice(server.calls.indexOf(`POST ${COMPLETE_PATH}`)))
        .toContain(call);
    }
  });

  test("후기 남기기를 누르면 성공 안내 없이 후기 작성으로 이동한다", async ({ page }) => {
    await setupRoom(page);
    await openRoom(page);
    await chooseMenu(page, "분실물 찾기 완료");
    await page.getByRole("button", { name: "후기 남기기" }).click();

    await expect(page).toHaveURL(new RegExp(`/write/review/${ROOM_ID}$`));
    await expect(page.getByText("찾기 완료로 처리했어요")).toBeHidden();
  });

  for (const { title, code, message } of [
    {
      title: "이미 완료된 게시글이면",
      code: "FIND_COMPLETION409-ALREADY_COMPLETED",
      message: "이미 찾기 완료된 게시글이에요",
    },
    {
      title: "처리에 실패하면",
      code: "COMMON500",
      message: "찾기 완료 처리에 실패했어요",
    },
  ]) {
    for (const button of ["나중에", "후기 남기기"]) {
      test(`${title} ${button}를 눌러도 안내가 보이고 모달이 남는다`, async ({ page }) => {
        const server = await setupRoom(page);
        server.state.completeStatus = code.includes("409") ? 409 : 500;
        server.state.completeCode = code;
        await openRoom(page);
        await chooseMenu(page, "분실물 찾기 완료");
        await page.getByRole("button", { name: button }).click();

        await expect(page.getByText(message)).toBeVisible();
        await expect(page.getByText(MODAL_TITLE)).toBeVisible();
      });
    }
  }
});
