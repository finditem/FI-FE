import { render } from "@testing-library/react";
import { useSearchParams } from "next/navigation";
import { PostItem, useGetSearchKeyword } from "@finditem/core/api";
import { MOCK_POST_ITEMS } from "@/mock/data";
import { trackSearchResults } from "@/utils/analytics/analytics";
import DefaultListSearch from "./DefaultListSearch";

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
}));

jest.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("@finditem/core/api", () => ({
  ...jest.requireActual("@finditem/core/api"),
  useGetSearchKeyword: jest.fn(),
}));

jest.mock("@/app/ErrorBoundary", () => ({
  ErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock("@/components", () => ({
  InputSearch: () => <input />,
}));

jest.mock("@finditem/core/react", () => ({
  useInfiniteScroll: () => ({ ref: { current: null } }),
}));

jest.mock("../_internal", () => ({
  PostSearchView: () => null,
}));

jest.mock("@/utils/analytics/analytics", () => ({
  trackClickSearchBar: jest.fn(),
  trackSearch: jest.fn(),
  trackSearchResults: jest.fn(),
}));

const mockUseGetSearchKeyword = useGetSearchKeyword as jest.Mock;

const renderWith = ({
  keyword,
  data = [],
  isSuccess = true,
  isPlaceholderData = false,
}: {
  keyword: string;
  data?: PostItem[];
  isSuccess?: boolean;
  isPlaceholderData?: boolean;
}) => {
  (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams({ keyword }));
  mockUseGetSearchKeyword.mockReturnValue({
    data,
    isSuccess,
    isPlaceholderData,
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  });
  return render(<DefaultListSearch />);
};

describe("<DefaultListSearch /> search_results 이벤트", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("결과를 받으면 결과 유무를 함께 보낸다", () => {
    renderWith({ keyword: "지갑", data: MOCK_POST_ITEMS });

    expect(trackSearchResults).toHaveBeenCalledWith("item", "지갑", true);
  });

  it("결과가 비어 있으면 false로 보낸다", () => {
    renderWith({ keyword: "지갑" });

    expect(trackSearchResults).toHaveBeenCalledWith("item", "지갑", false);
  });

  it("이전 검색어의 결과가 placeholder로 남아 있으면 보내지 않는다", () => {
    renderWith({ keyword: "지갑", data: MOCK_POST_ITEMS, isPlaceholderData: true });

    expect(trackSearchResults).not.toHaveBeenCalled();
  });

  it("응답을 받기 전이면 보내지 않는다", () => {
    renderWith({ keyword: "지갑", isSuccess: false });

    expect(trackSearchResults).not.toHaveBeenCalled();
  });
});
