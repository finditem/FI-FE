import { expect, test, type Page, type WebSocketRoute } from "@playwright/test";
import {
  MOCK_CHAT_MESSAGE_OLDER,
  MOCK_CHAT_MESSAGES,
  MOCK_CHAT_ROOM_FOUND,
  MOCK_CHAT_TRANSLATION_USAGE,
} from "@/mock/data/chat.data";
import { addRefreshCookie, MOCK_USERS_ME, setupProtectedSessionMocks } from "./utils/auth";

const ROOM_ID = MOCK_CHAT_ROOM_FOUND.roomId;
const ROOM_URL = `/chat/${MOCK_CHAT_ROOM_FOUND.postInfo.postId}?roomId=${ROOM_ID}`;
const MY_ID = MOCK_USERS_ME.result.userId;
const OPPONENT_ID = MOCK_CHAT_ROOM_FOUND.opponentUser.opponentUserId;
const [MY_MESSAGE, OPPONENT_MESSAGE] = MOCK_CHAT_MESSAGES;
const MESSAGES_PATH = `/api/chats/${ROOM_ID}/messages`;
const READ_PATH = `/api/chats/${ROOM_ID}/read`;
const IMAGES_PATH = `/api/chats/${ROOM_ID}/images`;
const USAGE_PATH = "/api/users/me/chat-translation-usage";
const TRANSLATION_PATH = `${MESSAGES_PATH}/${OPPONENT_MESSAGE.messageId}/translations`;
const SENT_IMAGE_URL = "/main/LostFindActions/home-lost-icon.svg";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

const ok = (result: unknown) => ({ isSuccess: true, code: "COMMON200", message: "OK", result });

/** 채팅 서버 역할을 하는 STOMP 소켓입니다. 구독이 끝난 뒤 메시지를 밀어 넣을 수 있습니다. */
const setupChatSocket = async (page: Page) => {
  const sent: { destination: string; body: unknown }[] = [];
  const subscriptions = new Map<string, string>();
  let socket: WebSocketRoute | undefined;

  await page.routeWebSocket(/\/api\/ws/, (ws) => {
    socket = ws;
    ws.onMessage((raw) => {
      const [head, body = ""] = raw.toString().replace(/\0$/, "").split("\n\n");
      const [command, ...lines] = head.split("\n");
      const headers = Object.fromEntries(
        lines.map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1)])
      );

      if (command === "CONNECT") ws.send("CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0");
      if (command === "SUBSCRIBE") subscriptions.set(headers.destination, headers.id);
      if (command === "SEND") {
        sent.push({ destination: headers.destination, body: JSON.parse(body) });
      }
    });
  });

  return {
    sent,
    waitForReady: () => expect.poll(() => subscriptions.has("/user/queue/messages")).toBe(true),
    receive: (message: { messageId: number; senderId: number; content: string }) => {
      const body = JSON.stringify({
        roomId: ROOM_ID,
        messageType: "TEXT",
        createdAt: "2026-01-15T14:20:00.000Z",
        ...message,
      });
      const destination = "/user/queue/messages";
      socket?.send(
        `MESSAGE\ndestination:${destination}\nsubscription:${subscriptions.get(destination)}\nmessage-id:${message.messageId}\n\n${body}\0`
      );
    },
  };
};

/** 채팅방이 부르는 조회와 변경을 모두 응답하고, 어떤 요청이 몇 번 왔는지 기록합니다. */
const setupChatRoom = async (page: Page) => {
  await setupProtectedSessionMocks(page);
  const socket = await setupChatSocket(page);
  const requests: { method: string; path: string; search: string; body: string | null }[] = [];
  const state = {
    messages: [...MOCK_CHAT_MESSAGES],
    usage: { ...MOCK_CHAT_TRANSLATION_USAGE },
    imageStatus: 200,
    translationStatus: 200,
    hasOlder: false,
  };
  let readDone = false;
  let refetchedAfterRead = 0;
  let releaseImage: (() => void) | undefined;
  let imageGate: Promise<void> | undefined;

  await page.route(
    (url) => url.pathname.startsWith(`/api/chats/${ROOM_ID}`) || url.pathname === USAGE_PATH,
    async (route) => {
      const request = route.request();
      const { pathname, search, searchParams } = new URL(request.url());
      requests.push({
        method: request.method(),
        path: pathname,
        search,
        body: pathname === IMAGES_PATH ? null : request.postData(),
      });

      if (pathname === MESSAGES_PATH) {
        const isFirstPage = !searchParams.get("cursor");
        if (readDone) refetchedAfterRead += 1;
        // 서버는 최신 메시지부터 돌려준다.
        return route.fulfill({
          json: ok(
            isFirstPage
              ? { messages: [...state.messages].reverse(), nextCursor: state.hasOlder ? 1 : null }
              : { messages: [MOCK_CHAT_MESSAGE_OLDER], nextCursor: null }
          ),
        });
      }
      if (pathname === USAGE_PATH) return route.fulfill({ json: ok(state.usage) });
      if (pathname === IMAGES_PATH) {
        await imageGate;
        if (state.imageStatus === 200) {
          state.messages.push({
            ...MY_MESSAGE,
            messageId: 50,
            messageType: "IMAGE",
            content: "",
            imageUrls: [SENT_IMAGE_URL],
          });
        }
        return route.fulfill({ status: state.imageStatus, json: ok(null) });
      }
      if (pathname === TRANSLATION_PATH) {
        if (state.translationStatus === 200) state.usage.usedCount += 1;
        return route.fulfill({
          status: state.translationStatus,
          json: ok({
            originalText: OPPONENT_MESSAGE.content,
            translatedText: "Yes, hello!",
            sourceLanguage: "KO",
            targetLanguage: "EN",
            ...state.usage,
          }),
        });
      }
      if (pathname === READ_PATH) {
        readDone = true;
        return route.fulfill({ json: ok(null) });
      }
      return route.fulfill({ json: ok(MOCK_CHAT_ROOM_FOUND) });
    }
  );

  return {
    socket,
    state,
    /** 들어갈 때의 읽음 처리와 그 뒤의 재조회가 끝나야, 이후 동작이 만든 변화만 확인할 수 있습니다. */
    waitForEntered: () => expect.poll(() => refetchedAfterRead).toBeGreaterThan(0),
    of: (path: string) => requests.filter((request) => request.path === path),
    holdImage: () => {
      imageGate = new Promise((resolve) => (releaseImage = resolve));
      return () => releaseImage?.();
    },
  };
};

const openRoom = async (page: Page, server: Awaited<ReturnType<typeof setupChatRoom>>) => {
  await page.goto(ROOM_URL);
  await expect(page.getByText(OPPONENT_MESSAGE.content, { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await server.waitForEntered();
};

const sendImage = async (page: Page) => {
  await page.locator("#ImageAttach").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await page.getByAltText("1번째 가져온 이미지").click();
  await page.getByRole("button", { name: "사진 전송 버튼" }).click();
};

test.describe("채팅방 메시지", () => {
  test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

  test("오래된 메시지부터 차례로 보이고 위로 올리면 이전 대화를 이어 붙인다", async ({ page }) => {
    const server = await setupChatRoom(page);
    server.state.hasOlder = true;
    // 위로 스크롤할 수 있도록 화면을 채운다.
    server.state.messages = Array.from({ length: 20 }, (_, index) => ({
      ...(index % 2 ? OPPONENT_MESSAGE : MY_MESSAGE),
      messageId: index + 1,
      content: index === 19 ? OPPONENT_MESSAGE.content : `${index + 1}번째 메시지`,
    }));
    await openRoom(page, server);

    const older = page.getByText(MOCK_CHAT_MESSAGE_OLDER.content);
    await expect(async () => {
      await page.getByText("1번째 메시지", { exact: true }).evaluate((element) => {
        element.closest(".overflow-y-scroll")?.scrollTo(0, 0);
      });
      await expect(older).toBeAttached({ timeout: 1_000 });
    }).toPass();

    const text = await page.locator(".overflow-y-scroll").innerText();
    const order = [
      MOCK_CHAT_MESSAGE_OLDER.content,
      "1번째 메시지",
      "2번째 메시지",
      OPPONENT_MESSAGE.content,
    ].map((content) => text.indexOf(content));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(server.of(MESSAGES_PATH).some(({ search }) => search.includes("cursor=1"))).toBe(true);
  });

  test("들어가면 읽음 처리하고 메시지와 알림을 다시 조회한다", async ({ page }) => {
    const order: string[] = [];
    page.on("requestfinished", (request) => order.push(new URL(request.url()).pathname));
    const server = await setupChatRoom(page);
    await openRoom(page, server);

    await expect.poll(() => server.of(READ_PATH).length).toBe(1);
    expect(server.of(READ_PATH)[0].method).toBe("PATCH");
    for (const path of [MESSAGES_PATH, `/api/chats/${ROOM_ID}`, "/api/notifications"]) {
      await expect.poll(() => order.slice(order.indexOf(READ_PATH)).includes(path)).toBe(true);
    }
  });

  test("상대 메시지를 실시간으로 받으면 바로 보이고 읽음 처리한다", async ({ page }) => {
    const server = await setupChatRoom(page);
    await openRoom(page, server);
    await server.socket.waitForReady();
    const readCount = server.of(READ_PATH).length;

    const message = { messageId: 10, senderId: OPPONENT_ID, content: "방금 보낸 메시지예요" };
    server.state.messages.push({ ...OPPONENT_MESSAGE, ...message });
    server.socket.receive(message);

    await expect(page.getByText(message.content)).toBeVisible();
    await expect.poll(() => server.of(READ_PATH).length).toBeGreaterThan(readCount);
  });

  test("메시지를 보내면 바로 보이고 서버가 확정해도 한 번만 보인다", async ({ page }) => {
    const server = await setupChatRoom(page);
    await openRoom(page, server);
    await server.socket.waitForReady();

    const content = "제가 잃어버린 지갑이에요";
    await page.getByPlaceholder("메시지 보내기").fill(content);
    await page.getByRole("button", { name: "전송 버튼" }).click();

    const message = page.getByText(content, { exact: true });
    await expect(message).toBeVisible();
    await expect(page.getByPlaceholder("메시지 보내기")).toHaveValue("");
    await expect
      .poll(() => server.socket.sent)
      .toEqual([{ destination: `/app/chats/${ROOM_ID}/send`, body: { content } }]);

    const translate = page.getByRole("button", { name: "번역" });
    await expect(translate.last()).toBeDisabled();
    server.socket.receive({ messageId: 11, senderId: MY_ID, content });
    await expect(translate.last()).toBeEnabled();
    await expect(message).toHaveCount(1);
  });

  test("사진을 보내면 응답 전에 보이고 성공하면 서버의 사진으로 바뀐다", async ({ page }) => {
    const server = await setupChatRoom(page);
    await openRoom(page, server);
    const release = server.holdImage();

    await sendImage(page);
    const pending = page.locator('img[src^="blob:"]');
    await expect(pending).toHaveCount(1);
    await expect.poll(() => server.of(IMAGES_PATH).length).toBe(1);
    expect(server.of(IMAGES_PATH)[0].method).toBe("POST");

    release();
    await expect(page.locator('img[src*="home-lost-icon"]')).toHaveCount(1);
    await expect(pending).toHaveCount(0);
  });

  test("사진 전송에 실패하면 미리 보인 사진이 사라진다", async ({ page }) => {
    const server = await setupChatRoom(page);
    server.state.imageStatus = 500;
    await openRoom(page, server);
    const release = server.holdImage();

    await sendImage(page);
    const pending = page.locator('img[src^="blob:"]');
    await expect(pending).toHaveCount(1);

    release();
    await expect(pending).toHaveCount(0);
    await expect(page.getByText(OPPONENT_MESSAGE.content, { exact: true })).toBeVisible();
  });
});

test.describe("채팅 메시지 번역", () => {
  test.beforeEach(({ context, baseURL }) => addRefreshCookie(context, baseURL));

  const translateButton = (page: Page) => page.getByRole("button", { name: "번역" }).last();

  test("번역하고 원문으로 되돌릴 수 있으며 사용 횟수를 다시 조회한다", async ({ page }) => {
    const server = await setupChatRoom(page);
    await openRoom(page, server);
    await expect(page.getByText("오늘 번역 3/20 사용")).toBeVisible();

    await translateButton(page).click();
    await expect(page.getByText("Yes, hello!")).toBeVisible();
    await expect(page.getByText("오늘 번역 4/20 사용")).toBeVisible();

    const [{ method, body }] = server.of(TRANSLATION_PATH);
    expect(method).toBe("POST");
    expect(JSON.parse(body ?? "")).toEqual({
      requestId: expect.any(String),
      roomVisitId: expect.any(String),
      targetLanguage: "KO",
    });

    await page.getByRole("button", { name: "원문 보기" }).click();
    await expect(page.getByText(OPPONENT_MESSAGE.content, { exact: true })).toBeVisible();
    await translateButton(page).click();
    await expect(page.getByText("Yes, hello!")).toBeVisible();
    expect(server.of(TRANSLATION_PATH)).toHaveLength(1);
  });

  test("번역에 실패하면 원문을 두고 실패 안내가 보인다", async ({ page }) => {
    const server = await setupChatRoom(page);
    server.state.translationStatus = 500;
    await openRoom(page, server);

    await translateButton(page).click();
    await expect(page.getByText("번역에 실패했어요. 다시 시도해주세요")).toBeVisible();
    await expect(page.getByText(OPPONENT_MESSAGE.content, { exact: true })).toBeVisible();
  });

  test("서버가 횟수 초과로 거절하면 제한 안내가 보인다", async ({ page }) => {
    const server = await setupChatRoom(page);
    server.state.translationStatus = 429;
    await openRoom(page, server);

    await translateButton(page).click();
    await expect(page.getByText("오늘 번역 횟수를 다 썼어요.")).toBeVisible();
  });

  test("오늘 횟수를 다 썼으면 번역을 요청하지 않고 제한 안내가 보인다", async ({ page }) => {
    const server = await setupChatRoom(page);
    server.state.usage.usedCount = server.state.usage.limit;
    await openRoom(page, server);
    await expect(page.getByText("오늘 번역 20/20 사용")).toBeVisible();

    await translateButton(page).click();
    await expect(page.getByText("오늘 번역 횟수를 다 썼어요.")).toBeVisible();
    expect(server.of(TRANSLATION_PATH)).toHaveLength(0);
  });
});
