import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CATEGORY,
  FEED_PARAM,
  FEED_PARAM_VALUE,
  MARKER_ID,
  PLACE_FILTER_PARAM,
  PLACE_ID_PARAM,
  POST_TYPE,
} from "../HOME_CONST";
import MainNaverMap from "./MainNaverMap";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock("@/components", () => ({
  BaseNaverMap: ({ onMarkerClick, onPlaceMarkerClick }: any) => (
    <>
      <button type="button" onClick={() => onMarkerClick(18, { lat: 37.54, lng: 127.05 })}>
        게시글 마커
      </button>
      <button type="button" onClick={() => onPlaceMarkerClick(6, { lat: 37.54, lng: 127.05 })}>
        장소 마커
      </button>
    </>
  ),
}));

jest.mock("@finditem/core/api", () => ({
  ...jest.requireActual("@finditem/core/api"),
  useGetMarker: () => ({ data: undefined }),
  isMarkerFetchDisabledByZoom: () => false,
  useSearchLocationPlaces: () => ({ data: undefined }),
  useNearbyPostMarkers: () => ({ data: undefined }),
  usePlaceSummary: () => ({ data: undefined }),
}));

jest.mock("@/store", () => ({
  useMainNaverMapStore: (selector: any) =>
    selector({ triggerZoomReset: jest.fn(), triggerMarkerSheetSnap: jest.fn() }),
}));

jest.mock("../../_hooks/useMainNaverMap/useMainNaverMap", () => ({
  __esModule: true,
  default: () => ({
    mapCenter: { lat: 37.54, lng: 127.05 },
    mapZoom: 15,
    setMapZoom: jest.fn(),
    setLatLng: jest.fn(),
  }),
}));

jest.mock("../../_hooks/useWatchUserLocation/useWatchUserLocation", () => ({
  __esModule: true,
  default: () => ({ userLocation: null, heading: null }),
}));

const mockPush = jest.fn();
const mockReplace = jest.fn();

const renderWithQuery = (query: string) => {
  (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(query));
  render(<MainNaverMap />);
};

describe("<MainNaverMap />", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, replace: mockReplace });
  });

  it("피드 시트에서 게시글 마커를 누르면 피드와 필터 쿼리를 지우고 marker-id만 남긴다", async () => {
    renderWithQuery(
      `${FEED_PARAM}=${FEED_PARAM_VALUE}&${POST_TYPE}=find&${CATEGORY}=wallet&search=성수역`
    );

    await userEvent.click(screen.getByRole("button", { name: "게시글 마커" }));

    expect(mockPush).toHaveBeenCalledWith(`/?${MARKER_ID}=18`, { scroll: false });
  });

  it("장소 상세에서 게시글 마커를 누르면 선택한 장소는 유지한다", async () => {
    renderWithQuery(`${PLACE_FILTER_PARAM}=cafe&${PLACE_ID_PARAM}=2`);

    await userEvent.click(screen.getByRole("button", { name: "게시글 마커" }));

    expect(mockPush).toHaveBeenCalledWith(
      `/?${PLACE_FILTER_PARAM}=cafe&${PLACE_ID_PARAM}=2&${MARKER_ID}=18`,
      { scroll: false }
    );
  });

  it("게시글 마커를 선택한 상태에서 장소 마커를 누르면 marker-id를 지우고 장소를 바꾼다", async () => {
    renderWithQuery(`${PLACE_FILTER_PARAM}=cafe&${PLACE_ID_PARAM}=2&${MARKER_ID}=18`);

    await userEvent.click(screen.getByRole("button", { name: "장소 마커" }));

    expect(mockReplace).toHaveBeenCalledWith(`/?${PLACE_FILTER_PARAM}=cafe&${PLACE_ID_PARAM}=6`, {
      scroll: false,
    });
  });
});
