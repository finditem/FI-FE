"use client";

import { useSearchParams } from "next/navigation";
import type { MapPostFilter } from "@/api/fetch/mapController";
import { CATEGORY, POST_TYPE } from "../../_components/HOME_CONST";

/**
 * 홈 주소창의 게시글 필터를 지도 게시글 조회 훅에 넘길 값으로 바꿉니다.
 *
 * @returns 게시글 종류, 상태, 분류. 주소창에 없거나 알 수 없는 종류는 `undefined`입니다.
 *
 * @remarks
 * 검색어는 화면마다 주소창의 이름이 달라 포함하지 않습니다.
 */

/**
 * @example
 * ```tsx
 * const filter = useMapPostFilter();
 * const { data } = useSearchLocation({ latitude, longitude, mapZoom, ...filter });
 * ```
 */

const useMapPostFilter = (): Omit<MapPostFilter, "keyword"> => {
  const searchParams = useSearchParams();
  const postType = searchParams.get(POST_TYPE)?.trim().toLowerCase();

  return {
    postType: postType === "lost" ? "LOST" : postType === "find" ? "FOUND" : undefined,
    postStatus: searchParams.get("postStatus") ?? undefined,
    category: searchParams.get(CATEGORY)?.toUpperCase(),
  };
};

export default useMapPostFilter;
