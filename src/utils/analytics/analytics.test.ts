const mockTrackingEvent = jest.fn();

jest.mock("../trackingEvent/trackingEvent", () => ({
  trackingEvent: (...args: unknown[]) => mockTrackingEvent(...args),
}));

// pendingSearch는 모듈 상태라 테스트마다 새로 불러와 이전 테스트의 검색이 남지 않게 한다.
const loadAnalytics = () => {
  let analytics: typeof import("./analytics");
  jest.isolateModules(() => {
    analytics = require("./analytics");
  });
  return analytics!;
};

describe("analytics", () => {
  beforeEach(() => {
    mockTrackingEvent.mockClear();
  });

  describe("trackSearch", () => {
    it("search 이벤트에 검색어와 검색 대상을 함께 보낸다", () => {
      const { trackSearch } = loadAnalytics();

      trackSearch("성수역", "location");

      expect(mockTrackingEvent).toHaveBeenCalledWith("search", {
        search_term: "성수역",
        search_type: "location",
      });
    });
  });

  describe("trackSearchResults", () => {
    it("결과가 있으면 has_results를 yes로 보낸다", () => {
      const { trackSearch, trackSearchResults } = loadAnalytics();

      trackSearch("지갑", "item");
      trackSearchResults("item", "지갑", true);

      expect(mockTrackingEvent).toHaveBeenLastCalledWith("search_results", {
        search_type: "item",
        has_results: "yes",
      });
    });

    it("결과가 없으면 has_results를 no로 보낸다", () => {
      const { trackSearch, trackSearchResults } = loadAnalytics();

      trackSearch("성수역", "location");
      trackSearchResults("location", "성수역", false);

      expect(mockTrackingEvent).toHaveBeenLastCalledWith("search_results", {
        search_type: "location",
        has_results: "no",
      });
    });

    it("기록된 검색 없이 호출하면 보내지 않는다", () => {
      const { trackSearchResults } = loadAnalytics();

      trackSearchResults("item", "지갑", true);

      expect(mockTrackingEvent).not.toHaveBeenCalled();
    });

    it("같은 검색의 결과는 한 번만 보낸다", () => {
      const { trackSearch, trackSearchResults } = loadAnalytics();

      trackSearch("지갑", "item");
      trackSearchResults("item", "지갑", true);
      trackSearchResults("item", "지갑", true);

      const resultCalls = mockTrackingEvent.mock.calls.filter(
        ([name]) => name === "search_results"
      );
      expect(resultCalls).toHaveLength(1);
    });

    it("검색어나 검색 대상이 다르면 보내지 않는다", () => {
      const { trackSearch, trackSearchResults } = loadAnalytics();

      trackSearch("지갑", "item");
      trackSearchResults("item", "에어팟", true);
      trackSearchResults("location", "지갑", true);

      expect(mockTrackingEvent).not.toHaveBeenCalledWith("search_results", expect.anything());
    });

    it("이전 검색의 늦은 응답은 보내지 않고 마지막 검색의 결과만 보낸다", () => {
      const { trackSearch, trackSearchResults } = loadAnalytics();

      trackSearch("지갑", "item");
      trackSearch("에어팟", "item");
      trackSearchResults("item", "지갑", true);
      trackSearchResults("item", "에어팟", false);

      const resultCalls = mockTrackingEvent.mock.calls.filter(
        ([name]) => name === "search_results"
      );
      expect(resultCalls).toEqual([["search_results", { search_type: "item", has_results: "no" }]]);
    });
  });

  describe("trackSelectMapCategory", () => {
    it("변경 전후 칩을 from_category, to_category로 보낸다", () => {
      const { trackSelectMapCategory } = loadAnalytics();

      trackSelectMapCategory("all", "cafe");

      expect(mockTrackingEvent).toHaveBeenCalledWith("select_map_category", {
        from_category: "all",
        to_category: "cafe",
      });
    });
  });

  describe("trackPostStart", () => {
    it("post_start 이벤트에 게시글 종류를 보낸다", () => {
      const { trackPostStart } = loadAnalytics();

      trackPostStart("found");

      expect(mockTrackingEvent).toHaveBeenCalledWith("post_start", { post_type: "found" });
    });
  });
});
