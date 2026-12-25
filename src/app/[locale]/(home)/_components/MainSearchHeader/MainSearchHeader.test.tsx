import { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSearchParams } from "next/navigation";
import { trackSearch } from "@/utils/analytics/analytics";
import MainSearchHeader from "./MainSearchHeader";

const mockPush = jest.fn();
const mockAddRecentSearch = jest.fn();

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
}));

jest.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("@finditem/core/react", () => ({
  useGeolocationPermissionGranted: () => false,
}));

jest.mock("@/store", () => ({
  useMainRecentSearch: (selector: (s: { addRecentSearch: jest.Mock }) => unknown) =>
    selector({ addRecentSearch: mockAddRecentSearch }),
  useMainNaverMapStore: (selector: (s: { userGpsAddress: string }) => unknown) =>
    selector({ userGpsAddress: "" }),
}));

jest.mock("@/components", () => ({
  Icon: () => null,
}));

jest.mock("../MainSearchChipList/MainSearchChipList", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("../SearchFocusDropdown/SearchFocusDropdown", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("../MainSearchLayout/MainSearchLayout", () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

jest.mock("@/utils/analytics/analytics", () => ({
  trackSearch: jest.fn(),
  trackClickSearchBar: jest.fn(),
}));

const mockUseSearchParams = useSearchParams as jest.Mock;

const submitSearch = async (keyword: string) => {
  const input = screen.getByRole("textbox");
  await userEvent.clear(input);
  await userEvent.type(input, `${keyword}{Enter}`);
};

describe("<MainSearchHeader /> search 이벤트", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("새 검색어를 제출하면 location 검색으로 보낸다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams());

    render(<MainSearchHeader />);
    await submitSearch("성수동");

    expect(trackSearch).toHaveBeenCalledWith("성수동", "location");
  });

  it("결과 화면과 다른 검색어를 제출하면 보낸다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams("search=성수동"));

    render(<MainSearchHeader />);
    await submitSearch("성수역");

    expect(trackSearch).toHaveBeenCalledWith("성수역", "location");
  });

  it("결과 화면과 같은 검색어를 다시 제출하면 보내지 않고 이동만 한다", async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams("search=성수동"));

    render(<MainSearchHeader />);
    await submitSearch(" 성수동 ");

    expect(trackSearch).not.toHaveBeenCalled();
    expect(mockAddRecentSearch).toHaveBeenCalledWith("성수동");
    expect(mockPush).toHaveBeenCalledWith(`/?search=${encodeURIComponent("성수동")}`);
  });
});
