import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { trackSelectMapCategory } from "@/utils/analytics/analytics";
import { FEED_PARAM, FEED_PARAM_VALUE, POST_TYPE } from "../HOME_CONST";
import HomeFilterSection from "./HomeFilterSection";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("@finditem/core/react", () => ({
  useHorizontalDragScroll: () => ({ ref: { current: null }, onMouseDown: jest.fn() }),
}));

jest.mock("./_internal/CategoryFilter/CategoryFilter", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@/utils/analytics/analytics", () => ({
  trackSelectMapCategory: jest.fn(),
}));

const mockReplace = jest.fn();
const mockUseSearchParams = useSearchParams as jest.Mock;

const FEED_QUERY = `${FEED_PARAM}=${FEED_PARAM_VALUE}`;

describe("<HomeFilterSection /> select_map_category 이벤트", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ replace: mockReplace });
    (usePathname as jest.Mock).mockReturnValue("/");
  });

  it("피드 시트에서 분실물에서 습득물로 바꾸면 lost에서 found로 보낸다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(`${FEED_QUERY}&${POST_TYPE}=lost`));

    render(<HomeFilterSection />);
    await userEvent.click(screen.getByText("find"));

    expect(trackSelectMapCategory).toHaveBeenCalledWith("lost", "found");
  });

  it("피드 시트에서 모두보기를 누르면 to_category를 all로 보낸다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(`${FEED_QUERY}&${POST_TYPE}=find`));

    render(<HomeFilterSection />);
    await userEvent.click(screen.getByText("all"));

    expect(trackSelectMapCategory).toHaveBeenCalledWith("found", "all");
  });

  it("이미 선택된 필터를 다시 누르면 보내지 않는다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(FEED_QUERY));

    render(<HomeFilterSection />);
    await userEvent.click(screen.getByText("all"));

    expect(trackSelectMapCategory).not.toHaveBeenCalled();
  });

  it("피드 시트가 아닌 검색 결과 시트에서는 보내지 않는다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams("search=성수동"));

    render(<HomeFilterSection />);
    await userEvent.click(screen.getByText("lost"));

    expect(trackSelectMapCategory).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalled();
  });
});
