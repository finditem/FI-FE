"use client";

import { useAxios, useAppCompositeInfiniteQuery } from "@finditem/core/api";
import { getServerMapLevel } from "@finditem/core/utils";
import { MapPostSummaryPostItem, MapPostSummaryResponse } from "../types/MapPostSummaryType";
import { MapPostFilter } from "../types/MapQueryType";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";

const MAP_SUMMARY_PAGE_SIZE = 10;

export type MapPostSummaryPageParam =
  | undefined
  | {
      lastDistance: number;
      lastPostId: number;
    };

interface UseMapPostSummaryParams extends MapPostFilter {
  mapZoom: number;
}

/**
 * 고른 게시글 마커 주변의 게시글을 거리순으로 이어서 조회한다.
 *
 * @param postId - 고른 마커의 게시글 번호. `0`이면 조회하지 않는다.
 * @param params - 네이버 줌과 게시글 필터
 *
 * @example
 * ```ts
 * const { data: posts, fetchNextPage } = useMapPostSummary(postId, { mapZoom, postType: "LOST" });
 * ```
 */
const useMapPostSummary = (
  postId: number,
  { mapZoom, postType, postStatus, category, keyword }: UseMapPostSummaryParams
) => {
  const axios = useAxios("public");
  const level = getServerMapLevel(mapZoom);

  const queryKey = [
    "map-post-summary",
    postId,
    level,
    postType ?? "all",
    postStatus ?? "",
    category ?? "",
    keyword ?? "",
  ] as const;

  const buildQueryString = (pageParam: MapPostSummaryPageParam) => {
    const params = new URLSearchParams();
    params.set("level", String(level));
    params.set("size", String(MAP_SUMMARY_PAGE_SIZE));
    if (postType) {
      params.set("postType", postType);
    }
    if (postStatus) {
      params.set("postStatus", postStatus);
    }
    if (category) {
      params.set("category", category);
    }
    if (keyword) {
      params.set("keyword", keyword);
    }
    if (pageParam) {
      params.set("lastDistance", String(pageParam.lastDistance));
      params.set("lastPostId", String(pageParam.lastPostId));
    }
    return params.toString();
  };

  return useAppCompositeInfiniteQuery<
    MapPostSummaryResponse,
    unknown,
    MapPostSummaryPostItem[],
    MapPostSummaryPageParam
  >(queryKey, {
    enabled: !!postId,
    placeholderData: keepPreviousData,
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const qs = buildQueryString(pageParam);
      const { data } = await axios.get<MapPostSummaryResponse>(
        `/main/posts/${postId}/summary?${qs}`
      );
      return data;
    },
    getNextPageParam: (lastPage) => {
      const r = lastPage.result;
      if (r?.hasNext && r.nextDistance != null && r.nextPostId != null) {
        return { lastDistance: r.nextDistance, lastPostId: r.nextPostId };
      }
      return undefined;
    },
    select: (data: InfiniteData<MapPostSummaryResponse>) =>
      data.pages.flatMap((page) => page.result?.posts ?? []),
  });
};

export default useMapPostSummary;
