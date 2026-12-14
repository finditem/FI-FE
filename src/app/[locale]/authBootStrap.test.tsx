/**
 * @jest-environment jest-fixed-jsdom
 */
import { render, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import AuthBootstrap from "./authBootStrap";
import { resetClientSession, startClientSession } from "@/api/_base/auth/authSession";
import { useAuthStore } from "@/store/useAuthStore/useAuthStore";
import { useAgreeStore } from "@/store/useAgreeStore/useAgreeStore";
import {
  MOCK_AUTH_EXPIRED_RESPONSE,
  MOCK_AUTH_REFRESH_RESPONSE,
  MOCK_AUTH_USER,
} from "@/mock/data/auth.data";

const mockRouter = { replace: jest.fn() };
let mockPathname = "/";
const mockDisconnectChat = jest.fn();
const mockDisconnectSSE = jest.fn();
jest.mock("@/i18n/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => mockRouter,
}));
jest.mock("@/api/fetch/chatRoom/api/chatSocket", () => ({
  disconnectChatSocket: () => mockDisconnectChat(),
}));
jest.mock("@/api/fetch/notification/api/notificationSSEClient", () => ({
  disconnectNotificationSSE: () => mockDisconnectSSE(),
}));

// 세션 전송 계층의 내부 구현 대신 네트워크 요청 단위로 응답을 정해, 인증 코드가 core로 옮겨져도 그대로 검증합니다.
const server = setupServer();
const refreshSucceeds = () => HttpResponse.json(MOCK_AUTH_REFRESH_RESPONSE);

describe("전역 인증 초기화", () => {
  let client: QueryClient;
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  beforeEach(async () => {
    jest.clearAllMocks();
    mockPathname = "/";
    await startClientSession();
    useAuthStore.getState().setStatus("checking");
    useAgreeStore.getState().login(true);
    client = new QueryClient();
    client.setQueryData(["users-me"], MOCK_AUTH_USER);
  });
  afterEach(() => {
    client.clear();
    server.resetHandlers();
  });
  afterAll(() => server.close());

  it("메인에서 refresh 401이면 캐시·약관 상태·실시간 연결을 함께 정리한다", async () => {
    server.use(
      http.post("*/auth/refresh", () =>
        HttpResponse.json(MOCK_AUTH_EXPIRED_RESPONSE, { status: 401 })
      ),
      http.delete("*/auth/session", () => new HttpResponse(null, { status: 200 }))
    );
    render(
      <QueryClientProvider client={client}>
        <AuthBootstrap hasToken />
      </QueryClientProvider>
    );
    await waitFor(() => expect(useAuthStore.getState().status).toBe("anonymous"));
    expect(client.getQueryData(["users-me"])).toBeUndefined();
    expect(useAgreeStore.getState().isLoggedIn).toBe(false);
    expect(mockDisconnectChat).toHaveBeenCalledTimes(1);
    expect(mockDisconnectSSE).toHaveBeenCalledTimes(1);
  });

  it("초기 통신 장애는 세션을 지우지 않고 포커스 복귀 시 복구한다", async () => {
    server.use(http.post("*/auth/refresh", () => HttpResponse.error()));
    render(
      <QueryClientProvider client={client}>
        <AuthBootstrap hasToken />
      </QueryClientProvider>
    );
    await waitFor(() => expect(useAuthStore.getState().status).toBe("unavailable"));
    expect(client.getQueryData(["users-me"])).toEqual(MOCK_AUTH_USER);
    expect(useAgreeStore.getState().isLoggedIn).toBe(true);
    server.use(http.post("*/auth/refresh", refreshSucceeds));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(useAuthStore.getState().status).toBe("authenticated"));
  });

  it.each([
    ["kakao", true],
    ["kakao", false],
    ["apple", true],
    ["apple", false],
  ] as const)(
    "%s 콜백의 쿠키 힌트가 %s일 때 보류한 세션도 메인 이동 후 다시 확인한다",
    async (provider, hasToken) => {
      mockPathname = `/auth/${provider}/callback`;
      const refresh = jest.fn(refreshSucceeds);
      server.use(http.post("*/auth/refresh", refresh));
      const view = (
        <QueryClientProvider client={client}>
          <AuthBootstrap hasToken={hasToken} />
        </QueryClientProvider>
      );
      const { rerender } = render(view);
      expect(useAuthStore.getState().status).toBe("anonymous");
      expect(refresh).not.toHaveBeenCalled();

      mockPathname = "/";
      if (!hasToken) {
        rerender(
          <QueryClientProvider client={client}>
            <AuthBootstrap hasToken={false} />
          </QueryClientProvider>
        );
        expect(useAuthStore.getState().status).toBe("anonymous");
        expect(refresh).not.toHaveBeenCalled();
      }
      rerender(
        <QueryClientProvider client={client}>
          <AuthBootstrap hasToken />
        </QueryClientProvider>
      );
      expect(useAuthStore.getState().status).toBe("checking");
      await waitFor(() => expect(useAuthStore.getState().status).toBe("authenticated"));
      expect(refresh).toHaveBeenCalledTimes(1);
    }
  );

  it("로그아웃으로 종료한 세션은 쿠키 힌트가 남아도 다시 확인하지 않는다", () => {
    resetClientSession();
    const refresh = jest.fn(refreshSucceeds);
    server.use(http.post("*/auth/refresh", refresh));
    render(
      <QueryClientProvider client={client}>
        <AuthBootstrap hasToken />
      </QueryClientProvider>
    );
    expect(useAuthStore.getState().status).toBe("anonymous");
    expect(refresh).not.toHaveBeenCalled();
  });
});
