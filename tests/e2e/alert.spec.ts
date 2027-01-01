import { test, expect, Page, Request } from "@playwright/test";
import {
  MOCK_ALERT_NOTIFICATION_EMPTY_LIST_RESPONSE,
  MOCK_ALERT_NOTIFICATION_ITEM,
  MOCK_ALERT_NOTIFICATION_LIST_RESPONSE,
} from "@/mock/data/alert.data";
import { createMockGetUserInquiryByIdResponse } from "@/mock/data";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";

const setupAlertNotificationMocks = async (
  page: Page,
  payload: typeof MOCK_ALERT_NOTIFICATION_LIST_RESPONSE
) => {
  await setupProtectedSessionMocks(page);

  await page.route("**/api/notifications**", (route) => {
    if (route.request().method() !== "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          isSuccess: true,
          code: "200",
          message: "OK",
          result: null,
        }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });
};

test.describe("알림 페이지", () => {
  test("헤더·카테고리 필터·알림 목록이 렌더링된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupAlertNotificationMocks(page, MOCK_ALERT_NOTIFICATION_LIST_RESPONSE);
    await page.goto("/alert");

    await expect(page.getByRole("heading", { level: 2, name: "알림" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "알림 페이지", includeHidden: true })
    ).toBeAttached();

    await expect(page.getByRole("button", { name: "전체 필터" })).toBeVisible();
    await expect(page.getByText("채팅 알림")).toBeVisible();
    await expect(page.getByText("새 메시지가 도착했습니다.")).toBeVisible();
  });

  test("채팅 카테고리 선택 시 URL에 category=chat 이 반영된다", async ({
    context,
    page,
    baseURL,
  }) => {
    await addRefreshCookie(context, baseURL);
    await setupAlertNotificationMocks(page, MOCK_ALERT_NOTIFICATION_LIST_RESPONSE);
    await page.goto("/alert");

    await Promise.all([
      page.waitForURL(/\/alert\?category=chat$/, { waitUntil: "commit", timeout: 20_000 }),
      page.getByRole("button", { name: "채팅 필터" }).click(),
    ]);
    await expect(page).toHaveURL(/\/alert\?category=chat$/);
  });

  test("알림이 없을 때 빈 상태 문구가 표시된다", async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    await setupAlertNotificationMocks(page, MOCK_ALERT_NOTIFICATION_EMPTY_LIST_RESPONSE);
    await page.goto("/alert");

    await expect(page.getByText("아직 새 소식이 없어요")).toBeVisible();
  });
});

const CHAT_TITLE = "채팅 알림이 왔어요";
const INQUIRY_TITLE = "문의 답변이 도착했어요";
const NOTICE_TITLE = "새 공지가 올라왔어요";
const SSE_TITLE = "실시간으로 온 알림이에요";

const CHAT_ALERT = { ...MOCK_ALERT_NOTIFICATION_ITEM, notificationId: 1, title: CHAT_TITLE };
const INQUIRY_ALERT = {
  ...MOCK_ALERT_NOTIFICATION_ITEM,
  notificationId: 2,
  type: "INQUIRY_REPLY" as const,
  referenceType: "INQUIRY" as const,
  referenceId: 5,
  title: INQUIRY_TITLE,
};
const NOTICE_ALERT = {
  ...MOCK_ALERT_NOTIFICATION_ITEM,
  notificationId: 3,
  type: "NOTICE" as const,
  referenceType: "NOTICE" as const,
  referenceId: 1,
  title: NOTICE_TITLE,
};

interface AlertServerOptions {
  /** 읽음과 삭제 요청을 500으로 실패시킬지 여부 */
  failMutations?: boolean;
  /** 알림 목록 한 페이지의 개수 */
  pageSize?: number;
  /** 연결하면 실시간으로 새 알림을 한 번 보낼지 여부 */
  sendRealtimeAlert?: boolean;
}

/**
 * 알림 API를 가짜 서버로 처리합니다. 읽음과 삭제가 성공하면 서버 데이터가 바뀌므로,
 * 화면이 목록을 다시 조회해야만 결과가 보입니다. 변경 요청을 기록해 돌려줍니다.
 */
const setupAlertServer = async (
  page: Page,
  { failMutations, pageSize = 20, sendRealtimeAlert }: AlertServerOptions = {}
) => {
  const mutations: Request[] = [];
  let alerts: (typeof MOCK_ALERT_NOTIFICATION_ITEM)[] = [CHAT_ALERT, INQUIRY_ALERT, NOTICE_ALERT];
  let hasSentRealtimeAlert = false;

  await setupProtectedSessionMocks(page);
  await page.route("**/api/auth/access-token", (route) =>
    route.fulfill({ json: { hasToken: true, tokenHash: "e2e" } })
  );
  await page.route(
    (url) => url.pathname.startsWith("/api/notifications"),
    (route) => {
      const request = route.request();
      const { pathname, searchParams } = new URL(request.url());

      if (pathname === "/api/notifications/subscribe") {
        if (!sendRealtimeAlert || hasSentRealtimeAlert) return route.abort();
        hasSentRealtimeAlert = true;
        const alert = { ...NOTICE_ALERT, notificationId: 4, title: SSE_TITLE };
        alerts = [alert, ...alerts];
        return route.fulfill({
          contentType: "text/event-stream",
          body: `event: notification\ndata: ${JSON.stringify(alert)}\n\n`,
        });
      }

      if (request.method() === "GET") {
        const type = searchParams.get("notificationType");
        const isUnreadOnly = searchParams.get("unreadOnly") === "true";
        const matched = alerts.filter(
          (alert) => (!type || alert.type === type) && (!isUnreadOnly || !alert.isRead)
        );
        const start = Number(searchParams.get("cursor") ?? 0);
        const end = start + pageSize;
        return route.fulfill({
          json: {
            ...MOCK_ALERT_NOTIFICATION_LIST_RESPONSE,
            result: {
              content: matched.slice(start, end),
              nextCursor: end,
              hasNext: matched.length > end,
            },
          },
        });
      }

      mutations.push(request);
      if (failMutations) {
        return route.fulfill({
          status: 500,
          json: { isSuccess: false, code: "COMMON500", message: "오류", result: null },
        });
      }
      if (pathname.endsWith("/all")) {
        alerts = [];
      } else {
        const { ids } = request.postDataJSON() as { ids: number[] };
        alerts = pathname.endsWith("/batch")
          ? alerts.filter(({ notificationId }) => !ids.includes(notificationId))
          : alerts.map((alert) =>
              ids.includes(alert.notificationId) ? { ...alert, isRead: true } : alert
            );
      }
      return route.fulfill({
        json: { isSuccess: true, code: "200", message: "OK", result: null },
      });
    }
  );

  return {
    getMutationCalls: () =>
      mutations.map(
        (request) =>
          `${request.method()} ${new URL(request.url()).pathname} ${request.postData() ?? ""}`
      ),
  };
};

/** 알림 목록은 브라우저에서 조회한 뒤 그려지므로, 알림이 보이면 바로 누를 수 있습니다. */
const openAlert = async (page: Page) => {
  await page.goto("/alert", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(CHAT_TITLE)).toBeVisible({ timeout: 30_000 });
};

const getAlertRow = (page: Page, title: string) =>
  page.getByRole("button").filter({ hasText: title });

test.describe("알림 읽음·삭제·수신", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await addRefreshCookie(context, baseURL);
  });

  test("알림을 누르면 읽음 처리한 뒤 목록을 다시 조회하고 해당 화면으로 이동한다", async ({
    page,
  }) => {
    const { getMutationCalls } = await setupAlertServer(page);
    await page.route("**/api/inquiries/5", (route) =>
      route.fulfill({ json: createMockGetUserInquiryByIdResponse(5, "문의 제목", "문의 내용") })
    );
    await openAlert(page);

    const refetched = page.waitForResponse(async (response) => {
      if (new URL(response.url()).searchParams.get("unreadOnly") !== "true") return false;
      const { result } = await response.json();
      return !result.content.some(({ title }: { title: string }) => title === INQUIRY_TITLE);
    });
    await getAlertRow(page, INQUIRY_TITLE).click();

    await expect(page).toHaveURL(/\/mypage\/inquiries\/5$/);
    await refetched;
    expect(getMutationCalls()).toEqual(['PUT /api/notifications/read-batch {"ids":[2]}']);
  });

  test("읽음 처리에 실패하면 안내 토스트가 보인다", async ({ page }) => {
    await setupAlertServer(page, { failMutations: true });
    await page.route("**/api/inquiries/5", (route) =>
      route.fulfill({ json: createMockGetUserInquiryByIdResponse(5, "문의 제목", "문의 내용") })
    );
    await openAlert(page);

    await getAlertRow(page, INQUIRY_TITLE).click();

    await expect(page.getByText("알림을 읽지 못했어요")).toBeVisible();
  });

  test("카테고리를 고르면 해당 종류의 알림만 보인다", async ({ page }) => {
    await setupAlertServer(page);
    await openAlert(page);

    await page.getByRole("button", { name: "채팅 필터" }).click();

    await expect(page.getByText(INQUIRY_TITLE)).toBeHidden();
    await expect(page.getByText(CHAT_TITLE)).toBeVisible();

    await page.getByRole("button", { name: "전체 필터" }).click();
    await expect(page.getByText(INQUIRY_TITLE)).toBeVisible();
  });

  test("알림이 한 페이지를 넘으면 다음 페이지가 이어서 보인다", async ({ page }) => {
    await setupAlertServer(page, { pageSize: 2 });
    await openAlert(page);

    await expect(page.getByText(NOTICE_TITLE)).toBeVisible();
    await expect(page.getByText(CHAT_TITLE)).toBeVisible();
  });

  test("고른 알림만 삭제한다", async ({ page }) => {
    const { getMutationCalls } = await setupAlertServer(page);
    await openAlert(page);

    await page.getByRole("button", { name: "삭제 화면 진입" }).click();
    await getAlertRow(page, INQUIRY_TITLE).click();
    await page.getByRole("button", { name: "선택 삭제" }).click();
    await page.getByRole("button", { name: "삭제하기" }).click();

    await expect(page.getByText(INQUIRY_TITLE)).toBeHidden();
    await expect(page.getByText(CHAT_TITLE)).toBeVisible();
    expect(getMutationCalls()).toEqual(['DELETE /api/notifications/batch {"ids":[2]}']);
  });

  test("전체 삭제하면 빈 상태 문구가 보인다", async ({ page }) => {
    const { getMutationCalls } = await setupAlertServer(page);
    await openAlert(page);

    await page.getByRole("button", { name: "삭제 화면 진입" }).click();
    await page.getByRole("button", { name: "전체 삭제" }).click();
    await page.getByRole("button", { name: "삭제하기" }).click();

    await expect(page.getByText("아직 새 소식이 없어요")).toBeVisible();
    expect(getMutationCalls().map((call) => call.split(" ").slice(0, 2).join(" "))).toEqual([
      "DELETE /api/notifications/all",
    ]);
  });

  test("실시간 알림을 받으면 스낵바가 뜨고 목록에도 나타난다", async ({ page }) => {
    await setupAlertServer(page, { sendRealtimeAlert: true });
    await openAlert(page);

    await expect(page.getByRole("button", { name: "알림 페이지로 이동" })).toBeVisible();
    await expect(getAlertRow(page, SSE_TITLE)).toBeVisible();
  });
});
