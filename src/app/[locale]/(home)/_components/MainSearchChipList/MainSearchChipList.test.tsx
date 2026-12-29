import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { trackSelectMapCategory } from "@/utils/analytics/analytics";
import {
  FEED_PARAM,
  FEED_PARAM_VALUE,
  MARKER_ID,
  PLACE_FILTER_PARAM,
  PLACE_ID_PARAM,
  POST_TYPE,
} from "../HOME_CONST";
import MainSearchChipList from "./MainSearchChipList";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("@finditem/core/react", () => ({
  useHorizontalDragScroll: () => ({ ref: { current: null }, onMouseDown: jest.fn() }),
}));

jest.mock("@/utils/analytics/analytics", () => ({
  trackSelectMapCategory: jest.fn(),
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const mockPush = jest.fn();
const mockUseSearchParams = useSearchParams as jest.Mock;

const parseQueryPath = (path: string) => new URLSearchParams(path.split("?")[1] ?? "");

describe("<MainSearchChipList />", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
  });

  it("다른 장소 칩으로 전환하면 이전에 선택한 장소의 place-id를 지운다", async () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams(`${PLACE_FILTER_PARAM}=popup&${PLACE_ID_PARAM}=7`)
    );

    render(<MainSearchChipList />);
    await userEvent.click(screen.getByRole("button", { name: "cafe" }));

    const params = parseQueryPath(mockPush.mock.calls[0][0]);
    expect(params.get(PLACE_FILTER_PARAM)).toBe("cafe");
    expect(params.has(PLACE_ID_PARAM)).toBe(false);
  });

  it("선택된 장소 칩을 다시 눌러 해제하면 place-id도 함께 지운다", async () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams(`${PLACE_FILTER_PARAM}=popup&${PLACE_ID_PARAM}=7`)
    );

    render(<MainSearchChipList />);
    await userEvent.click(screen.getByRole("button", { name: "popup" }));

    expect(mockPush.mock.calls[0][0]).toBe("/");
  });

  it.each([
    ["popup", `${PLACE_FILTER_PARAM}=popup`],
    ["cafe", `${PLACE_FILTER_PARAM}=cafe`],
    ["food", `${PLACE_FILTER_PARAM}=restaurant`],
    ["lost", `${FEED_PARAM}=${FEED_PARAM_VALUE}&${POST_TYPE}=lost`],
    ["found", `${FEED_PARAM}=${FEED_PARAM_VALUE}&${POST_TYPE}=find`],
  ])("게시글 마커를 선택한 상태에서 %s 칩을 누르면 marker-id를 지운다", async (chip, expected) => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(`${MARKER_ID}=18`));

    render(<MainSearchChipList />);
    await userEvent.click(screen.getByRole("button", { name: chip }));

    expect(mockPush).toHaveBeenCalledWith(`/?${expected}`, { scroll: false });
  });

  it("marker-id가 남은 상태에서 선택된 칩을 해제하면 메인 시트로 돌아간다", async () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams(`${PLACE_FILTER_PARAM}=cafe&${MARKER_ID}=18`)
    );

    render(<MainSearchChipList />);
    await userEvent.click(screen.getByRole("button", { name: "cafe" }));

    expect(mockPush).toHaveBeenCalledWith("/", { scroll: false });
  });

  describe("select_map_category 이벤트", () => {
    it("선택된 칩이 없을 때 칩을 고르면 all에서 고른 칩으로 보낸다", async () => {
      mockUseSearchParams.mockReturnValue(new URLSearchParams());

      render(<MainSearchChipList />);
      await userEvent.click(screen.getByRole("button", { name: "cafe" }));

      expect(trackSelectMapCategory).toHaveBeenCalledWith("all", "cafe");
    });

    it("다른 칩으로 전환하면 이전 칩에서 새 칩으로 보낸다", async () => {
      mockUseSearchParams.mockReturnValue(
        new URLSearchParams(`${FEED_PARAM}=${FEED_PARAM_VALUE}&${POST_TYPE}=lost`)
      );

      render(<MainSearchChipList />);
      await userEvent.click(screen.getByRole("button", { name: "found" }));

      expect(trackSelectMapCategory).toHaveBeenCalledWith("lost", "found");
    });

    it("선택된 칩을 다시 눌러 해제하면 to_category를 all로 보낸다", async () => {
      mockUseSearchParams.mockReturnValue(new URLSearchParams(`${PLACE_FILTER_PARAM}=popup`));

      render(<MainSearchChipList />);
      await userEvent.click(screen.getByRole("button", { name: "popup" }));

      expect(trackSelectMapCategory).toHaveBeenCalledWith("popup", "all");
    });

    it("맛집 칩은 restaurant로 보낸다", async () => {
      mockUseSearchParams.mockReturnValue(new URLSearchParams());

      render(<MainSearchChipList />);
      await userEvent.click(screen.getByRole("button", { name: "food" }));

      expect(trackSelectMapCategory).toHaveBeenCalledWith("all", "restaurant");
    });
  });
});
