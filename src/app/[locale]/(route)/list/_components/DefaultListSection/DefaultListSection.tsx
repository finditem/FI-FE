"use client";

import { startTransition, useEffect, useOptimistic, useRef } from "react";
import { useTranslations } from "next-intl";
import { useInView } from "react-intersection-observer";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useGetPostCount, useGetPosts } from "@/api/fetch/post";
import { useGetPublicDataCount } from "@/api/fetch/publicData";
import { FilterSection, PublicDataList, Tab } from "@/components";
import { ItemStatus } from "@/types";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll/useInfiniteScroll";
import { useFilterParams } from "@/hooks";
import { cn } from "@/utils";
import { DefaultList, ListBanner, ListSourceChips, PublicDataCompactFilter } from "../_internal";
import useTabs from "../../_hooks/useTabs/useTabs";
import type { ListSource } from "../../_types/ListSource";
import { convertListSourceFilters } from "../../_utils/convertListSourceFilters/convertListSourceFilters";

type PostType = "LOST" | "FOUND";

interface DefaultListProps {
  searchUpdateQuery: (key: string, value?: string) => void;
}

const DefaultListSection = ({ searchUpdateQuery }: DefaultListProps) => {
  const t = useTranslations("DefaultListSection");
  const tabs = useTabs();
  const { type, region, category, sort, findStatus } = useFilterParams();
  const normalizedType = type?.toLowerCase();
  const urlType = (normalizedType ?? "lost") as "lost" | "found";
  // 주소 변경은 서버 왕복(RSC)이 끝나야 반영된다. 그동안 탭과 목록 요청이 먼저 바뀌도록 낙관적으로 고른 값을 쓴다.
  const [selectedType, setSelectedType] = useOptimistic(urlType);
  const postType: PostType = selectedType === "found" ? "FOUND" : "LOST";

  // `우리동네`(찾길 게시글)와 `경찰청`(경찰청 분실물·습득물)은 같은 화면에서 목록만 바꿔 보여 준다.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSource: ListSource = searchParams.get("source") === "police" ? "police" : "local";
  const [source, setSource] = useOptimistic(urlSource);
  const isPolice = source === "police";
  // 경찰청 필터는 같은 쿼리 키에 경찰청 코드를 담으므로 게시글 필터 훅(useFilterParams)으로 읽지 않는다.
  const policeFilters = {
    region: searchParams.get("region") ?? "",
    category: searchParams.get("category") ?? "",
  };

  const postStatus: ItemStatus | undefined =
    findStatus && findStatus.trim() !== "" ? (findStatus as ItemStatus) : undefined;

  const {
    data: listData,
    isPlaceholderData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetPosts({
    address: region ?? "",
    postType,
    postStatus,
    category,
    sortType: sort ?? "LATEST",
    enabled: !isPolice,
  });
  // 탭마다 개수가 필요해 지금 고른 탭과 상관없이 분실·발견을 각각 센다. 필터는 목록과 같은 조건을 쓴다.
  const countFilters = { address: region ?? "", postStatus, category };
  const { data: postLostCount } = useGetPostCount({
    ...countFilters,
    postType: "LOST",
    enabled: !isPolice,
  });
  const { data: postFoundCount } = useGetPostCount({
    ...countFilters,
    postType: "FOUND",
    enabled: !isPolice,
  });
  const { data: policeLostCount } = useGetPublicDataCount({
    ...policeFilters,
    type: "lost",
    enabled: isPolice,
  });
  const { data: policeFoundCount } = useGetPublicDataCount({
    ...policeFilters,
    type: "found",
    enabled: isPolice,
  });
  const counts = isPolice
    ? { lost: policeLostCount, found: policeFoundCount }
    : { lost: postLostCount, found: postFoundCount };
  const { ref: listRef } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  // 고정 헤더(56px) 아래로 배너가 완전히 사라졌을 때만 밑줄 탭을 띄운다.
  const { ref: bannerRef, inView: isBannerVisible } = useInView({
    initialInView: true,
    rootMargin: "-56px 0px 0px 0px",
  });
  const handleTabChange = (key: string) =>
    startTransition(() => {
      setSelectedType(key as "lost" | "found");
      searchUpdateQuery("type", key);
    });
  // 기획: 출처를 바꿔도 양쪽에 공통으로 걸 수 있는 조건(시·도 지역, 짝이 있는 카테고리)은 유지한다.
  // 정렬, 찾음 여부, 기간은 경찰청에 없는 조건이라 비운다.
  const handleSourceChange = (next: ListSource) =>
    startTransition(() => {
      setSource(next);
      const carried = convertListSourceFilters(
        { region: searchParams.get("region") ?? "", category: searchParams.get("category") ?? "" },
        next
      );
      const params = new URLSearchParams({ type: selectedType });
      if (next === "police") params.set("source", "police");
      if (carried.region) params.set("region", carried.region);
      if (carried.category) params.set("category", carried.category);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  const sourceChips = <ListSourceChips selected={source} onChange={handleSourceChange} />;

  // 탭·출처·필터를 바꾸면 목록이 처음부터 다시 그려진다. 이미 필터 영역 아래까지 내려와 있었다면
  // 맨 위(배너)로 튀어 오르지 않고 필터 영역이 고정 헤더와 탭 바로 아래에 오도록 맞춘다.
  // 그래서 필터 시트와 해제 버튼은 주소를 바꿀 때 스크롤을 건드리지 않는다(scroll: false).
  const filterAreaRef = useRef<HTMLDivElement>(null);
  const queryString = searchParams.toString();
  const prevQueryString = useRef(queryString);
  useEffect(() => {
    if (prevQueryString.current === queryString) return;
    prevQueryString.current = queryString;

    const filterArea = filterAreaRef.current;
    if (!filterArea) return;
    const stickyOffset = parseFloat(getComputedStyle(filterArea).scrollMarginTop) || 0;
    if (filterArea.getBoundingClientRect().top < stickyOffset) {
      filterArea.scrollIntoView({ block: "start" });
    }
  }, [queryString]);

  return (
    <section className="h-hf-base">
      <div ref={bannerRef}>
        <ListBanner
          tabs={tabs}
          selected={selectedType}
          onValueChange={handleTabChange}
          counts={counts}
        />
      </div>

      {/* 높이 0인 sticky 자리에 밑줄 탭을 겹쳐 두어, 나타날 때 목록이 밀리지 않게 한다. */}
      <div className="sticky top-[56px] z-10 h-0">
        <Tab
          tabs={tabs}
          className={cn(
            "bg-white transition-opacity",
            isBannerVisible ? "invisible opacity-0" : "visible opacity-100"
          )}
          selected={selectedType}
          onValueChange={handleTabChange}
        />
      </div>

      {/* scroll-mt: 고정 헤더(56px) + 밑줄 탭(61px). 위 스크롤 보정이 이 값을 읽는다. */}
      <div ref={filterAreaRef} className="scroll-mt-[117px]">
        {isPolice ? (
          <>
            <PublicDataCompactFilter trailing={sourceChips} />
            <PublicDataList />
          </>
        ) : (
          <>
            <FilterSection variant="compact" trailing={sourceChips} />
            <ErrorBoundary toastMessage={t("errorToast")}>
              <DefaultList
                listData={listData}
                listRef={listRef}
                hasNextPage={hasNextPage}
                isRefreshing={isPlaceholderData}
              />
            </ErrorBoundary>
          </>
        )}
      </div>
    </section>
  );
};

export default DefaultListSection;
