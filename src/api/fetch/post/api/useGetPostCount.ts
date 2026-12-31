"use client";

import { useEffect, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { useAppQuery } from "@finditem/core/api";
import { useAuthStore } from "@finditem/core/store";
import {
  buildPostSearchQuery,
  type PostSearchQueryParams,
} from "@/utils/buildPostSearchQuery/buildPostSearchQuery";
import { PostSearchResponse } from "../types/PostItemType";

/**
 * 목록 조건에 맞는 게시글의 전체 개수를 조회합니다.
 *
 * @remarks
 * 개수 전용 API가 없어 `/posts/search`를 `size=1`로 불러 응답의 `postCount`만 꺼냅니다.
 * 정렬은 개수에 영향을 주지 않으므로 받지 않습니다. 분실·발견 탭에 각각의 개수를 보여 주려고
 * `postType`만 바꿔 두 번 호출하는 용도입니다. 목록 훅(`useGetPosts`)과 같은 이유로
 * 인증 상태가 정해진 뒤에 요청합니다.
 *
 * @param params - 목록 조회와 같은 검색 조건. `size`와 `sortType`은 무시합니다.
 *
 * @returns `data`가 개수인 쿼리 결과. 필터를 바꾸는 동안에는 직전 개수를 유지합니다.
 *
 * @example
 * ```tsx
 * const { data: lostCount } = useGetPostCount({ postType: "LOST", address: region });
 * ```
 */
export const useGetPostCount = ({
  address,
  postType,
  postStatus = "",
  category,
  enabled = true,
}: Omit<PostSearchQueryParams, "size" | "sortType"> & {
  /** false면 요청하지 않는다. 경찰청 목록을 보는 동안처럼 개수가 필요 없을 때 끈다. 기본값 true */
  enabled?: boolean;
}) => {
  const query = buildPostSearchQuery({ address, size: 1, postType, postStatus, category });

  const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return useAppQuery<PostSearchResponse, unknown, number>(
    "public",
    ["posts", "count", address, postType, postStatus, category],
    `/posts/search?${query}`,
    {
      placeholderData: keepPreviousData,
      select: (data) => data.result.postCount,
      enabled: enabled && isMounted && isAuthInitialized,
    }
  );
};
