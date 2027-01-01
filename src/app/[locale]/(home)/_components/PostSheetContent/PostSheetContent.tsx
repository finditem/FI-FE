"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useSearchLocation } from "@/api/fetch/mapController";
import { PostListItem } from "@/components";
import useMapPostFilter from "../../_hooks/useMapPostFilter/useMapPostFilter";
import MainSearchEmpty from "../MainSearchEmpty/MainSearchEmpty";
import HomeFilterSection from "../HomeFilterSection/HomeFilterSection";
import SearchLoading from "../SearchLoading/SearchLoading";
import { useInfiniteScroll } from "@finditem/core/react";
import { useVWorldAddressSearch } from "@/hooks";
import { useMainNaverMapStore } from "@/store";
import { trackSearchResults } from "@/utils/analytics/analytics";

const PostSheetContent = () => {
  const searchParams = useSearchParams();
  const mapZoom = useMainNaverMapStore((s) => s.mapZoom);
  const filter = useMapPostFilter();
  const searchKeyword = searchParams.get("search")?.trim() ?? "";

  const {
    data: addressResults = [],
    isLoading: isCoordinatePending,
    isError: isCoordinateError,
    isPlaceholderData: isCoordinatePlaceholder,
    isDebouncing: isCoordinateDebouncing,
  } = useVWorldAddressSearch(searchKeyword);

  const firstAddress = addressResults[0];
  const latitude = Number(firstAddress?.point?.y ?? NaN);
  const longitude = Number(firstAddress?.point?.x ?? NaN);
  const hasValidCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

  const {
    data: posts = [],
    isPending: isPostPending,
    isSuccess: isPostSuccess,
    isPlaceholderData: isPostPlaceholder,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSearchLocation({
    latitude,
    longitude,
    mapZoom,
    ...filter,
    keyword: searchParams.get("search") ?? undefined,
  });

  const { ref: loadMoreRef } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  // 주소 검색과 게시글 조회가 모두 지금 검색어의 응답일 때만 결과 유무를 보낸다.
  // 주소를 찾지 못한 경우도 정상 응답이므로 결과 없음으로 보낸다.
  useEffect(() => {
    if (searchKeyword.length < 2 || isCoordinateDebouncing || isCoordinatePlaceholder) return;
    if (isCoordinatePending || isCoordinateError) return;

    if (!hasValidCoordinates) {
      trackSearchResults("location", searchKeyword, false);
      return;
    }

    if (!isPostSuccess || isPostPlaceholder) return;
    trackSearchResults("location", searchKeyword, posts.length > 0);
  }, [
    searchKeyword,
    isCoordinateDebouncing,
    isCoordinatePlaceholder,
    isCoordinatePending,
    isCoordinateError,
    hasValidCoordinates,
    isPostSuccess,
    isPostPlaceholder,
    posts.length,
  ]);

  if (searchKeyword.length < 2) return <MainSearchEmpty />;
  if (isCoordinatePending || (hasValidCoordinates && isPostPending)) return <SearchLoading />;
  if (isCoordinateError || !hasValidCoordinates) return <MainSearchEmpty />;

  return (
    <>
      <HomeFilterSection />
      <ul className="-mx-5 mt-2 space-y-2">
        {posts.map((post) => (
          <PostListItem key={post.id} post={post} keyword={searchKeyword} />
        ))}
      </ul>
      {posts.length === 0 && <MainSearchEmpty />}
      {hasNextPage && <div ref={loadMoreRef} className="h-10 shrink-0" aria-hidden />}
    </>
  );
};

export default PostSheetContent;
