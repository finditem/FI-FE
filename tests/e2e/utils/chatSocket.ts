import { expect, type Page, type WebSocketRoute } from "@playwright/test";

const MESSAGES = "/user/queue/messages";
const LIST_UPDATES = "/user/queue/list-updates";

interface IncomingMessage {
  roomId: number;
  messageId: number;
  senderId: number;
  content: string;
}

/**
 * 채팅 서버 역할을 하는 STOMP 소켓입니다.
 * 구독이 끝난 뒤 메시지와 목록 소식을 밀어 넣을 수 있습니다.
 */
export const setupChatSocket = async (page: Page) => {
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

  const push = (destination: string, body: unknown) =>
    socket?.send(
      `MESSAGE\ndestination:${destination}\nsubscription:${subscriptions.get(destination)}\nmessage-id:1\n\n${JSON.stringify(body)}\0`
    );

  return {
    sent,
    waitForReady: () => expect.poll(() => subscriptions.has(MESSAGES)).toBe(true),
    waitForListReady: () => expect.poll(() => subscriptions.has(LIST_UPDATES)).toBe(true),
    receive: (message: IncomingMessage) =>
      push(MESSAGES, {
        messageType: "TEXT",
        createdAt: "2026-01-15T14:20:00.000Z",
        ...message,
      }),
    updateList: () => push(LIST_UPDATES, {}),
  };
};
