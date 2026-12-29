import { test, expect, Page } from "@playwright/test";
import { setupUnreadNotificationMocks } from "./utils/auth";
import { MOCK_PREFERRED_LANGUAGE_RESPONSE } from "@/mock/data/mypage.data";

const POST_ID = 1;

const MOCK_AUTH_REFRESH = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: { userId: 1, temporaryPassword: false },
};

const makeMockPostDetail = (
  overrides: Partial<{ isMine: boolean; favoriteStatus: boolean; postStatus: string }> = {}
) => ({
  isSuccess: true,
  code: "200",
  message: "OK",
  result: {
    id: POST_ID,
    title: "테스트 분실물 제목",
    content: "명동 근처에서 전자기기를 잃어버렸습니다.",
    address: "서울특별시 중구 명동길 14",
    latitude: 37.5636,
    longitude: 126.9849,
    postType: "LOST",
    postStatus: "SEARCHING",
    radius: 3000,
    category: "ELECTRONICS",
    favoriteCount: 5,
    favoriteStatus: false,
    viewCount: 100,
    isNew: false,
    isHot: true,
    createdAt: "2024-01-15T12:00:00Z",
    date: "2025-01-14T09:30:00",
    isMine: false,
    imageResponseList: [],
    postUserInformation: {
      userId: 2,
      nickName: "테스트유저",
      profileImage: "",
      postCount: 3,
      chattingCount: 1,
    },
    ...overrides,
  },
});

const MOCK_POST_META = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: {
    title: "테스트 분실물 제목",
    summary: "명동 근처에서 전자기기를 잃어버렸습니다.",
    thumbnailUrl: "",
    address: "서울특별시 중구 명동길 14",
    likeCount: 5,
    commentCount: 2,
    viewCount: 100,
  },
};

const MOCK_SIMILAR_EMPTY = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: [],
};

const MOCK_COMMENTS = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: {
    comments: [
      {
        id: 10,
        deleted: false,
        depth: 0,
        content: "혹시 제 물건 아닌가요?",
        createdAt: "2024-01-15T13:00:00Z",
        authorResponse: { userId: 3, nickName: "댓글유저", profileImage: "" },
        childCommentCount: 0,
        imageList: [],
        likeCount: 0,
        isLike: false,
        canEdit: false,
        canDelete: false,
      },
    ],
    hasNext: false,
    nextPage: 0,
    totalCommentCount: 1,
    remainingCount: 0,
  },
};

const MOCK_USERS_ME = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: { userId: 1, nickName: "나", profileImage: "", email: "test@test.com" },
};

const MOCK_EMPTY_POST_LIST = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: { hasNext: false, nextCursor: null, postList: [] },
};

const MOCK_MUTATION_SUCCESS = { isSuccess: true, code: "200", message: "OK", result: null };

const MOCK_MUTATION_ERROR = { isSuccess: false, code: "500", message: "ERROR", result: null };

type SetupOptions = {
  isMine?: boolean;
  favoriteStatus?: boolean;
  postStatus?: "SEARCHING" | "FOUND";
};

async function setupDetailPageMocks(page: Page, options: SetupOptions = {}) {
  await setupUnreadNotificationMocks(page);
  const { isMine = false, favoriteStatus = false, postStatus = "SEARCHING" } = options;

  await page.route("**/api/auth/refresh", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_AUTH_REFRESH),
    })
  );

  await page.route(`**/api/posts/${POST_ID}`, (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeMockPostDetail({ isMine, favoriteStatus, postStatus })),
      });
    }
    return route.continue();
  });

  await page.route(`**/api/posts/${POST_ID}/share`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_POST_META),
    })
  );

  await page.route(`**/api/posts/${POST_ID}/similar`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_SIMILAR_EMPTY),
    })
  );

  /* 댓글 조회는 로그인 여부와 무관하게 동작하므로 항상 목을 등록한다 */
  await page.route(`**/api/comments/posts/${POST_ID}**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_COMMENTS),
    })
  );

  await page.route("**/api/users/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_USERS_ME),
    })
  );

  /*
   * 로그인 상태면 상세 페이지가 선호 언어를 조회한다. 목이 없으면 CI의 실제 백엔드가 가짜 토큰에 401을 주고,
   * 인증 인터셉터가 로그아웃해 로그인 페이지로 이동시켜 이후 동작 검증이 실패한다.
   */
  await page.route("**/api/users/me/preferred-language", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_PREFERRED_LANGUAGE_RESPONSE),
    })
  );

  await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
}

async function confirmPostDelete(page: Page) {
  await page.getByTestId("post-detail-menu-button").click();
  await page.getByTestId("post-menu-delete-button").click();
  await expect(page.getByTestId("post-delete-modal-title")).toBeVisible();
  await page.getByTestId("post-delete-confirm-button").click();
}

const getFavoriteCountButton = (page: Page) => page.getByRole("button", { name: /^즐겨찾기/ });

test.describe("게시글 상세 페이지", () => {
  test("비로그인 상태에서 게시글 정보가 정상 렌더링된다", async ({ page }) => {
    await setupDetailPageMocks(page);

    await page.goto(`/list/${POST_ID}`);

    await expect(
      page.getByRole("heading", { name: "테스트 분실물 제목", level: 1, exact: true })
    ).toBeVisible();

    await expect(page.getByText("명동 근처에서 전자기기를 잃어버렸습니다.")).toBeVisible();

    await expect(page.getByText("찾아요", { exact: true })).toBeVisible();
    await expect(page.getByText("전자기기", { exact: true })).toBeVisible();

    await expect(page.getByText("테스트유저")).toBeVisible();

    await expect(page.getByTestId("post-chat-button")).toBeVisible();
  });

  test("비로그인 상태에서도 댓글 목록이 표시된다", async ({ page }) => {
    await setupDetailPageMocks(page);

    await page.goto(`/list/${POST_ID}`);

    await expect(page.getByText("혹시 제 물건 아닌가요?")).toBeVisible();
  });

  test("비로그인 상태에서 댓글 작성 시 게스트 로그인 모달이 뜬다", async ({ page }) => {
    await setupDetailPageMocks(page);

    await page.goto(`/list/${POST_ID}`);

    /* 전송 버튼은 dev 서버의 React Query Devtools 플로팅 버튼과 겹치므로 Enter로 제출한다 */
    const commentInput = page.getByPlaceholder("메시지 보내기");
    await commentInput.fill("비회원 댓글");
    await commentInput.press("Enter");

    await expect(page.getByRole("heading", { name: "로그인이 필요한 기능이에요." })).toBeVisible({
      timeout: 3000,
    });
  });

  test("로그인 상태에서 댓글 목록이 표시된다", async ({ context, page }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page);

    await page.goto(`/list/${POST_ID}`);

    await expect(page.getByText("혹시 제 물건 아닌가요?")).toBeVisible();
  });

  test("로그인 상태에서 즐겨찾기를 추가할 수 있다", async ({ context, page }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { favoriteStatus: false });

    let favoriteCalled = false;
    await page.route(`**/api/posts/${POST_ID}/favorites`, (route) => {
      if (route.request().method() === "POST") {
        favoriteCalled = true;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ isSuccess: true, code: "200", message: "OK", result: null }),
        });
      }
      return route.continue();
    });

    await page.goto(`/list/${POST_ID}`);

    await page.getByTestId("post-detail-favorite-button").click();
    /* 요청은 클릭 이후 비동기로 나가므로 route 핸들러가 실행될 때까지 기다린다 */
    await expect.poll(() => favoriteCalled).toBe(true);
    await expect(page.getByText("즐겨찾기가 등록되었어요.")).toBeVisible();
  });

  test("로그인 상태에서 즐겨찾기를 제거할 수 있다", async ({ context, page }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { favoriteStatus: true });

    let deleteCalledMethod = "";
    await page.route(`**/api/posts/${POST_ID}/favorites`, (route) => {
      deleteCalledMethod = route.request().method();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ isSuccess: true, code: "200", message: "OK", result: null }),
      });
    });

    await page.goto(`/list/${POST_ID}`);
    await page.getByTestId("post-detail-favorite-button").click();
    await expect.poll(() => deleteCalledMethod).toBe("DELETE");
    await expect(page.getByText("즐겨찾기가 삭제되었어요.")).toBeVisible();
  });

  for (const { action, favoriteStatus, optimisticCount, errorMessage } of [
    {
      action: "등록",
      favoriteStatus: false,
      optimisticCount: 6,
      errorMessage: "즐겨찾기 등록에 실패했어요.",
    },
    {
      action: "삭제",
      favoriteStatus: true,
      optimisticCount: 4,
      errorMessage: "즐겨찾기 삭제에 실패했어요.",
    },
  ]) {
    test(`즐겨찾기 ${action}에 실패하면 먼저 바뀐 개수가 되돌아가고 실패 토스트가 보인다`, async ({
      context,
      page,
    }) => {
      await context.addCookies([
        { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
      ]);
      await setupDetailPageMocks(page, { favoriteStatus });

      let failFavorite = () => {};
      const favoriteResponseGate = new Promise<void>((resolve) => {
        failFavorite = resolve;
      });
      await page.route(`**/api/posts/${POST_ID}/favorites`, async (route) => {
        await favoriteResponseGate;
        await route.fulfill({ status: 500, json: MOCK_MUTATION_ERROR });
      });

      await page.goto(`/list/${POST_ID}`);
      await expect(getFavoriteCountButton(page)).toHaveText("즐겨찾기5회");
      await expect(page.getByTestId("post-detail-favorite-button")).toBeVisible();

      /*
       * 요청이 끝나면 상세를 다시 조회한다. 그 응답이 오면 캐시 복구가 빠져도 개수가 맞아 보이므로,
       * 재조회 응답을 막아 복구 자체를 검증한다.
       */
      await page.route(`**/api/posts/${POST_ID}`, () => {});

      await page.getByTestId("post-detail-favorite-button").click();
      await expect(getFavoriteCountButton(page)).toHaveText(`즐겨찾기${optimisticCount}회`);

      failFavorite();
      await expect(page.getByText(errorMessage)).toBeVisible();
      await expect(getFavoriteCountButton(page)).toHaveText("즐겨찾기5회");
    });
  }

  test("본인 게시글에서 메뉴를 열면 수정·삭제·상태변경 항목이 표시된다", async ({
    context,
    page,
  }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { isMine: true });

    await page.goto(`/list/${POST_ID}`);

    await page.getByTestId("post-detail-menu-button").click();

    await expect(page.getByTestId("post-menu-edit-button")).toBeVisible();
    await expect(page.getByTestId("post-menu-delete-button")).toBeVisible();
    await expect(page.getByTestId("post-menu-status-button")).toBeVisible();
  });

  test("타인 게시글에서 메뉴를 열면 신고·차단 항목이 표시된다", async ({ context, page }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { isMine: false });

    await page.goto(`/list/${POST_ID}`);

    await page.getByTestId("post-detail-menu-button").click();

    await expect(page.getByTestId("post-report-button")).toBeVisible();
    await expect(page.getByTestId("post-block-button")).toBeVisible();
  });

  test("본인 게시글을 삭제하면 성공 토스트가 보이고 목록으로 이동한다", async ({
    context,
    page,
  }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { isMine: true });
    await page.route("**/api/posts/search**", (route) =>
      route.fulfill({ json: MOCK_EMPTY_POST_LIST })
    );

    let deleteBody: unknown = null;
    await page.route(`**/api/posts/${POST_ID}`, (route) => {
      if (route.request().method() !== "DELETE") return route.fallback();
      deleteBody = route.request().postDataJSON();
      return route.fulfill({ json: MOCK_MUTATION_SUCCESS });
    });

    await page.goto(`/list/${POST_ID}`);
    await confirmPostDelete(page);

    await expect(page.getByText("게시글 삭제가 완료되었어요")).toBeVisible();
    await expect(page).toHaveURL(/\/list$/);
    expect(deleteBody).toEqual({ postId: POST_ID });
  });

  test("본인 게시글 삭제에 실패하면 실패 토스트가 보이고 상세 화면에 머문다", async ({
    context,
    page,
  }) => {
    await context.addCookies([
      { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
    ]);
    await setupDetailPageMocks(page, { isMine: true });
    await page.route(`**/api/posts/${POST_ID}`, (route) =>
      route.request().method() === "DELETE"
        ? route.fulfill({ status: 500, json: MOCK_MUTATION_ERROR })
        : route.fallback()
    );

    await page.goto(`/list/${POST_ID}`);
    await confirmPostDelete(page);

    await expect(page.getByText("게시글 삭제에 실패했어요")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/list/${POST_ID}$`));
  });

  for (const { from, to, menuLabel, nextMenuLabel, successMessage, errorMessage } of [
    {
      from: "SEARCHING",
      to: "FOUND",
      menuLabel: "찾았어요 상태로 변경",
      nextMenuLabel: "찾아요 상태로 변경",
      successMessage: "게시글을 찾았어요 상태로 변경했어요",
      errorMessage: "게시글을 찾았어요 상태로 변경하지 못했어요",
    },
    {
      from: "FOUND",
      to: "SEARCHING",
      menuLabel: "찾아요 상태로 변경",
      nextMenuLabel: "찾았어요 상태로 변경",
      successMessage: "게시글을 찾아요 상태로 변경했어요",
      errorMessage: "게시글을 찾아요 상태로 변경하지 못했어요",
    },
  ] as const) {
    test(`게시글을 ${to} 상태로 바꾸면 성공 토스트가 보이고 바뀐 상태를 다시 불러온다`, async ({
      context,
      page,
    }) => {
      await context.addCookies([
        { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
      ]);
      await setupDetailPageMocks(page, { isMine: true, postStatus: from });

      let statusBody: unknown = null;
      await page.route(`**/api/posts/${POST_ID}/status`, (route) => {
        statusBody = route.request().postDataJSON();
        return route.fulfill({ json: MOCK_MUTATION_SUCCESS });
      });
      await page.route(`**/api/posts/${POST_ID}`, (route) =>
        statusBody
          ? route.fulfill({ json: makeMockPostDetail({ isMine: true, postStatus: to }) })
          : route.fallback()
      );

      await page.goto(`/list/${POST_ID}`);
      await page.getByTestId("post-detail-menu-button").click();
      await expect(page.getByTestId("post-menu-status-button")).toHaveText(menuLabel);
      await page.getByTestId("post-menu-status-button").click();

      await expect(page.getByText(successMessage)).toBeVisible();
      expect(statusBody).toEqual({ postStatus: to });

      await page.getByTestId("post-detail-menu-button").click();
      await expect(page.getByTestId("post-menu-status-button")).toHaveText(nextMenuLabel);
    });

    test(`게시글을 ${to} 상태로 바꾸지 못하면 실패 토스트가 보이고 상태가 그대로다`, async ({
      context,
      page,
    }) => {
      await context.addCookies([
        { name: "refresh_token", value: "fake-token", domain: "localhost", path: "/" },
      ]);
      await setupDetailPageMocks(page, { isMine: true, postStatus: from });
      await page.route(`**/api/posts/${POST_ID}/status`, (route) =>
        route.fulfill({ status: 500, json: MOCK_MUTATION_ERROR })
      );

      await page.goto(`/list/${POST_ID}`);
      await page.getByTestId("post-detail-menu-button").click();
      await page.getByTestId("post-menu-status-button").click();

      await expect(page.getByText(errorMessage)).toBeVisible();
      await page.getByTestId("post-detail-menu-button").click();
      await expect(page.getByTestId("post-menu-status-button")).toHaveText(menuLabel);
    });
  }

  test("존재하지 않는 게시글 접근 시 스켈레톤 에러 상태를 보여준다", async ({ page }) => {
    await setupUnreadNotificationMocks(page);
    await page.route("**/api/auth/refresh", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_AUTH_REFRESH),
      })
    );
    await page.route(`**/api/posts/${POST_ID}`, (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ isSuccess: false, code: "404", message: "Not Found", result: null }),
      })
    );
    await page.route(`**/api/posts/${POST_ID}/share`, (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ result: null }),
      })
    );
    await page.route(`**/api/posts/${POST_ID}/similar`, (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ result: null }),
      })
    );
    /* 댓글 조회가 실제 백엔드로 나가지 않도록 목을 등록한다 */
    await page.route(`**/api/comments/posts/${POST_ID}**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_COMMENTS),
      })
    );
    await page.route("https://oapi.map.naver.com/**", (route) => route.abort());
    /*
     * 서버 MSW가 내려주는 게시글 이미지는 외부 주소라, 이미지 최적화가 외부에서 받아 오다 CI에서 시간 초과가 난다.
     * 이 테스트는 이미지가 필요 없으므로 요청을 막는다.
     */
    await page.route("**/_next/image**", (route) => route.abort());

    /*
     * 실패 토스트는 잠시 뒤 사라진다. load 이벤트까지 기다리면 페이지가 느리게 뜨는 환경에서
     * 토스트가 사라진 뒤에 검증을 시작하므로, DOM이 준비되는 시점부터 바로 기다린다.
     */
    await page.goto(`/list/${POST_ID}`, { waitUntil: "domcontentloaded" });

    await expect(page.getByText("게시글 불러오기에 실패했어요")).toBeVisible({ timeout: 5000 });
  });
});
