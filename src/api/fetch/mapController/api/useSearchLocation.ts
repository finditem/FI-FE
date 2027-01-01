"use client";

import { useAxios, useAppCompositeInfiniteQuery } from "@finditem/core/api";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";
import { MapPostSummaryPageParam } from "./useMapPostSummary";
import { MapPostFilter } from "../types/MapQueryType";
import { MapPostSummaryPostItem, MapPostSummaryResponse } from "../types/MapPostSummaryType";
import { getServerMapLevel } from "@finditem/core/utils";

const SEARCH_LOCATION_PAGE_SIZE = 10;

interface UseSearchLocationParams extends MapPostFilter {
  latitude: number;
  longitude: number;
  mapZoom: number;
}

/**
 * 좌표 주변의 게시글을 거리순으로 이어서 조회한다. 좌표가 숫자가 아니면 조회하지 않는다.
 *
 * @param params - 기준 좌표, 네이버 줌, 게시글 필터
 *
 * @example
 * ```ts
 * const { data: posts } = useSearchLocation({ latitude, longitude, mapZoom, keyword: "성수역" });
 * ```
 */
const useSearchLocation = ({
  latitude,
  longitude,
  mapZoom,
  postType,
  postStatus,
  category,
  keyword,
}: UseSearchLocationParams) => {
  const level = getServerMapLevel(mapZoom);
  const axios = useAxios("public");

  const queryKey = [
    "search-location-posts",
    latitude,
    longitude,
    level,
    postType ?? "all",
    postStatus ?? "",
    category ?? "",
    keyword ?? "",
  ] as const;

  const buildQueryString = (pageParam: MapPostSummaryPageParam) => {
    const params = new URLSearchParams();
    params.set("latitude", String(latitude));
    params.set("longitude", String(longitude));
    params.set("level", String(level));
    params.set("size", String(SEARCH_LOCATION_PAGE_SIZE));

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

  const isValidCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

  return useAppCompositeInfiniteQuery<
    MapPostSummaryResponse,
    unknown,
    MapPostSummaryPostItem[],
    MapPostSummaryPageParam
  >(queryKey, {
    enabled: isValidCoordinates && level > 0,
    placeholderData: keepPreviousData,
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const qs = buildQueryString(pageParam);
      const { data } = await axios.get<MapPostSummaryResponse>(`/main/posts/search-location?${qs}`);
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

export default useSearchLocation;
