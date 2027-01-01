"use client";

import { useAppInfiniteQuery } from "@finditem/core/api";
import { GetNoticesResponse, NoticeItem } from "../types/NoticesType";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";

interface UseGetNoticesParams {
  /** 공지 분류 */
  category?: string;
  /** 제목과 내용에서 찾을 검색어 */
  keyword?: string;
  /** 정렬 기준. 대소문자를 구분하지 않는다. */
  sortType?: string;
  /** 한 페이지에 불러올 개수 (default: 10) */
  size?: number;
}

/**
 * 공지 목록을 커서 기반 무한 스크롤로 조회한다. 주소의 파라미터는 읽지 않으므로, 검색 조건은 쓰는 쪽에서
 * 넘긴다.
 *
 * @param params - 검색 조건과 한 페이지의 개수
 *
 * @example
 * ```ts
 * const { data: notices, fetchNextPage } = useGetNotices({ keyword: "점검", sortType: "LATEST" });
 * ```
 */
export const useGetNotices = ({
  category,
  keyword,
  sortType,
  size = 10,
}: UseGetNoticesParams = {}) => {
  const sortTypeForApi = sortType ? sortType.toUpperCase() : undefined;

  const params = new URLSearchParams();
  params.set("size", String(size));
  if (category) params.set("category", category);
  if (keyword) params.set("keyword", keyword);
  if (sortTypeForApi) params.set("sortType", sortTypeForApi);

  return useAppInfiniteQuery<GetNoticesResponse, unknown, NoticeItem[]>(
    "public",
    ["notices", category, keyword, sortTypeForApi, size],
    `/notices?${params.toString()}`,
    {
      placeholderData: keepPreviousData,
      getNextPageParam: (lastPage) =>
        lastPage.result.hasNext ? (lastPage.result.nextCursor ?? undefined) : undefined,
      select: (data: InfiniteData<GetNoticesResponse>) =>
        data.pages.flatMap((page) => page.result.content),
      throwOnError: true,
      suspense: true,
    }
  );
};
