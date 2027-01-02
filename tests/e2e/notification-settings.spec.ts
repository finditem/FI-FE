import { test, expect, Page } from "@playwright/test";
import { DEFAULT_NOTIFICATION_SETTING } from "@/app/[locale]/(route)/mypage/notifications/_constants/DEFAULT_NOTIFICATION_SETTING";
import { addRefreshCookie, setupProtectedSessionMocks } from "./utils/auth";

/** 알림 설정 API를 가짜 서버로 처리합니다. 변경이 성공해야만 다음 조회 결과가 바뀝니다. */
const setupSettingServer = async (page: Page, { failUpdate = false } = {}) => {
  const updates: unknown[] = [];
  let setting = {
    ...DEFAULT_NOTIFICATION_SETTING,
    browserNotificationEnabled: true,
    chatEnabled: true,
  };

  await setupProtectedSessionMocks(page);
  await page.route("**/api/notifications/settings", (route) => {
    const request = route.request();
    if (request.method() === "PUT") {
      updates.push(request.postDataJSON());
      if (failUpdate) {
        return route.fulfill({
          status: 500,
          json: { isSuccess: false, code: "COMMON500", message: "오류", result: null },
        });
      }
      setting = { ...setting, ...request.postDataJSON() };
    }
    return route.fulfill({
      json: { isSuccess: true, code: "200", message: "OK", result: setting },
    });
  });

  return updates;
};

const openSettings = async (page: Page) => {
  await page.goto("/mypage/notifications", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "채팅 토글" })).toBeEnabled({ timeout: 30_000 });
};

test.describe("알림 설정", () => {
  test.beforeEach(async ({ context, page, baseURL }) => {
    await addRefreshCookie(context, baseURL);
    // 헤드리스 브라우저는 알림 권한을 허용할 수 없어, 허용된 상태로 고정합니다.
    await page.addInitScript(() => {
      Object.defineProperty(Notification, "permission", { get: () => "granted" });
    });
  });

  test("토글을 끄면 해당 설정만 바꾸고 바뀐 상태가 보인다", async ({ page }) => {
    const updates = await setupSettingServer(page);
    await openSettings(page);

    const toggle = page.getByRole("button", { name: "채팅 토글" });
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();

    await expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(updates).toEqual([{ chatEnabled: false }]);
  });

  test("변경에 실패하면 안내 토스트가 보이고 원래 상태로 남는다", async ({ page }) => {
    await setupSettingServer(page, { failUpdate: true });
    await openSettings(page);

    const toggle = page.getByRole("button", { name: "채팅 토글" });
    await toggle.click();

    await expect(page.getByText("알림 설정 변경에 실패했어요")).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  test("카테고리 키워드를 적용하면 고른 카테고리가 목록에 보인다", async ({ page }) => {
    const updates = await setupSettingServer(page);
    await openSettings(page);

    await page.getByRole("button", { name: "카테고리 키워드 선택" }).click();
    await page.getByRole("button", { name: "지갑" }).click();
    await page.getByRole("button", { name: "적용하기" }).click();

    await expect(page.getByRole("button", { name: "지갑", exact: true })).toBeVisible();
    expect(updates).toEqual([{ enabledCategories: ["WALLET"] }]);
  });
});
