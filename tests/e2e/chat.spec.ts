import { test, expect, Page } from "@playwright/test";
import {
  MOCK_CHAT_LIST_EMPTY_RESPONSE,
  MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE,
  MOCK_CHAT_ITEM,
  MOCK_CHAT_LIST_WITH_WITHDRAWN_RESPONSE,
} from "@/mock/data/chat.data";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";
import { setupChatSocket } from "./utils/chatSocket";

const setupChatListMocks = async (
  page: Page,
  payload: typeof MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE
) => {
  await setupProtectedSessionMocks(page);

  await page.route("**/api/users/me/chats**", (route) => {
    if (route.request().method() !== "GET") {
      return route.continue();
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });
};

test.describe("채팅 목록 페이지", () => {
  test.beforeEach(async ({ page }) => {
    await page.routeWebSocket(/\/api\/ws/, (ws) => {
      ws.close();
    });
  });

  test("헤더·채팅 목록 한 줄이 렌더링된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupChatListMocks(page, MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE);
    await page.goto("/chat");

    await expect(page.getByRole("heading", { level: 2, name: "채팅" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "채팅 목록 페이지", includeHidden: true })
    ).toBeAttached();

    await expect(page.getByText(MOCK_CHAT_ITEM.contactUser.nickname)).toBeVisible();
    await expect(page.getByText(MOCK_CHAT_ITEM.postInfo.address)).toBeVisible();
    await expect(
      page.getByRole("link", { name: new RegExp(MOCK_CHAT_ITEM.contactUser.nickname) })
    ).toBeVisible();
  });

  test("지역 선택 필터 클릭 시 지역 검색 모드로 전환된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupChatListMocks(page, MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE);
    await page.goto("/chat");

    await Promise.all([
      page.waitForURL(/[?&]search=region/, { waitUntil: "commit", timeout: 20_000 }),
      page.getByRole("button", { name: "지역 선택 필터" }).click(),
    ]);
    await expect(page).toHaveURL(/[?&]search=region/);
    await expect(page.getByRole("heading", { level: 2, name: "지역 선택" })).toBeVisible();
    await expect(page.getByPlaceholder("시/군/구를 입력해 주세요.")).toBeVisible();
  });

  test("탈퇴한 상대 채팅은 목록에 탈퇴 문구로 표시된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupChatListMocks(page, MOCK_CHAT_LIST_WITH_WITHDRAWN_RESPONSE);
    await page.goto("/chat");

    await expect(page.getByRole("heading", { level: 2, name: "채팅" })).toBeVisible();
    await expect(page.getByText("탈퇴한 회원")).toBeVisible();
    await expect(page.getByText(MOCK_CHAT_ITEM.postInfo.address)).toBeVisible();
  });

  test("채팅이 없을 때 빈 상태 문구가 표시된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupChatListMocks(page, MOCK_CHAT_LIST_EMPTY_RESPONSE);
    await page.goto("/chat");

    await expect(page.getByText("아직 채팅 내역이 없어요")).toBeVisible();
  });
});

const SECOND_NICKNAME = "두 번째 상대";

/** 목록 조회를 기록하고, 첫 페이지 뒤에 한 페이지를 더 돌려줍니다. */
const setupPagedChatList = async (page: Page) => {
  await setupProtectedSessionMocks(page);
  const socket = await setupChatSocket(page);
  const queries: Record<string, string>[] = [];
  const state = { status: 200, unreadCount: 1 };

  await page.route(
    (url) => url.pathname === "/api/users/me/chats",
    (route) => {
      const query = Object.fromEntries(new URL(route.request().url()).searchParams);
      queries.push(query);
      if (state.status !== 200) return route.fulfill({ status: state.status, json: {} });

      const chatRooms = query.cursor
        ? [
            {
              ...MOCK_CHAT_ITEM,
              roomId: 2,
              contactUser: { ...MOCK_CHAT_ITEM.contactUser, nickname: SECOND_NICKNAME },
            },
          ]
        : [{ ...MOCK_CHAT_ITEM, unreadCount: state.unreadCount }];
      return route.fulfill({
        json: {
          ...MOCK_CHAT_LIST_FIRST_PAGE_RESPONSE,
          result: { chatRooms, nextCursor: query.cursor ? null : "next" },
        },
      });
    }
  );

  return { socket, state, queries };
};

test.describe("채팅 목록 조회", () => {
  test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

  test("주소의 지역과 종류, 정렬로 조회하고 다음 페이지를 이어 붙인다", async ({ page }) => {
    const { queries } = await setupPagedChatList(page);
    await page.goto(`/chat?region=${encodeURIComponent("서울시 강남구")}&type=found&sort=oldest`);

    await expect(page.getByText(MOCK_CHAT_ITEM.contactUser.nickname)).toBeVisible();
    await expect(page.getByText(SECOND_NICKNAME)).toBeVisible();

    const filter = { size: "10", type: "FOUND", address: "서울시 강남구", sort: "OLDEST" };
    expect(queries[0]).toEqual(filter);
    expect(queries).toContainEqual({ ...filter, cursor: "next" });
  });

  test("종류를 고르면 그 종류로 다시 조회한다", async ({ page }) => {
    const { queries } = await setupPagedChatList(page);
    await page.goto("/chat");
    await expect(page.getByText(MOCK_CHAT_ITEM.contactUser.nickname)).toBeVisible();
    expect(queries[0]).toEqual({ size: "10", type: "", address: "", sort: "LATEST" });

    await page.getByRole("button", { name: "발견/분실" }).click();
    await page.getByRole("button", { name: "분실", exact: true }).click();

    await expect
      .poll(() => queries)
      .toContainEqual({ size: "10", type: "LOST", address: "", sort: "LATEST" });
  });

  test("새 메시지 소식을 실시간으로 받으면 안 읽은 수를 다시 조회한다", async ({ page }) => {
    const { socket, state } = await setupPagedChatList(page);
    await page.goto("/chat");
    // 다음 페이지까지 그려진 뒤에 보내야 재조회가 다음 페이지 조회와 겹치지 않는다.
    await expect(page.getByText(SECOND_NICKNAME)).toBeVisible();
    await socket.waitForListReady();

    state.unreadCount = 7;
    socket.updateList();
    await expect(page.getByText(/^읽지 않은 메시지\s*7$/)).toBeVisible();
  });

  test("목록 조회에 실패하면 실패 안내가 보인다", async ({ page }) => {
    const { state } = await setupPagedChatList(page);
    state.status = 400;
    await page.goto("/chat");
    await expect(page.getByText("채팅 목록을 불러오지 못했어요")).toBeVisible({ timeout: 20_000 });
  });
});
