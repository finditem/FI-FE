import { act, renderHook, waitFor } from "@testing-library/react";
import { DEFAULT_LAT_LNG } from "@/constants";
import { useMainNaverMapStore } from "@/store";
import { clearMainGeoSessionConfirmed, markMainGeoSessionConfirmed } from "@/utils/mainGeoSession";
import useMainNaverMap from "./useMainNaverMap";

describe("useMainNaverMap", () => {
  const originalGeolocation = navigator.geolocation;
  const originalPermissions = navigator.permissions;

  beforeEach(() => {
    useMainNaverMapStore.getState().clearLatLng();
  });

  afterEach(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      writable: true,
      value: originalGeolocation,
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      writable: true,
      value: originalPermissions,
    });
    clearMainGeoSessionConfirmed();
  });

  it("navigator.geolocation이 없으면 즉시 권한 확정으로 처리한다", async () => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useMainNaverMap());

    await waitFor(() => {
      expect(result.current.isPermissionResolved).toBe(true);
    });

    expect(result.current.mapCenter).toEqual(DEFAULT_LAT_LNG);
  });

  it("zoomResetSignal이 변경되면 너무 축소된 지도를 줌 14까지 확대한다", async () => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      writable: true,
      value: undefined,
    });

    useMainNaverMapStore.setState({ mapZoom: 11 });

    const { result } = renderHook(() => useMainNaverMap());

    await waitFor(() => {
      expect(result.current.isPermissionResolved).toBe(true);
    });

    act(() => {
      useMainNaverMapStore.getState().triggerZoomReset();
    });

    await waitFor(() => {
      expect(useMainNaverMapStore.getState().mapZoom).toBe(14);
    });
  });

  it("zoomResetSignal이 변경돼도 이미 줌 14보다 확대돼 있으면 그대로 둔다", async () => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      writable: true,
      value: undefined,
    });

    useMainNaverMapStore.setState({ mapZoom: 16 });

    const { result } = renderHook(() => useMainNaverMap());

    await waitFor(() => {
      expect(result.current.isPermissionResolved).toBe(true);
    });

    act(() => {
      useMainNaverMapStore.getState().triggerZoomReset();
    });

    await waitFor(() => {
      expect(useMainNaverMapStore.getState().mapZoom).toBe(16);
    });
  });

  describe("저장소에 지난 방문의 중심 좌표가 남아 있을 때", () => {
    const SAVED_LAT_LNG = { lat: 35.1796, lng: 129.0756 };
    const queryState = (state: PermissionState) => ({ query: async () => ({ state }) });
    const queryFailure = { query: () => Promise.reject(new Error("query failed")) };

    const renderWithPermissions = async (permissions: unknown) => {
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        writable: true,
        value: { getCurrentPosition: jest.fn() },
      });
      Object.defineProperty(navigator, "permissions", {
        configurable: true,
        writable: true,
        value: permissions,
      });
      useMainNaverMapStore.setState({ latLng: SAVED_LAT_LNG });

      const { result } = renderHook(() => useMainNaverMap());
      await waitFor(() => {
        expect(result.current.isPermissionResolved).toBe(true);
      });
      return result;
    };

    it.each([
      ["권한이 denied", queryState("denied")],
      ["권한이 prompt", queryState("prompt")],
      ["Permissions API 미지원", undefined],
      ["권한 조회 실패", queryFailure],
    ])("%s이면 기본 위치로 초기화한다", async (_, permissions) => {
      const result = await renderWithPermissions(permissions);

      expect(result.current.mapCenter).toEqual(DEFAULT_LAT_LNG);
    });

    it.each([
      ["권한이 prompt", queryState("prompt")],
      ["권한 조회 실패", queryFailure],
    ])("%s여도 이번 세션에 위치를 받은 적이 있으면 유지한다", async (_, permissions) => {
      markMainGeoSessionConfirmed();

      const result = await renderWithPermissions(permissions);

      expect(result.current.mapCenter).toEqual(SAVED_LAT_LNG);
    });
  });
});
