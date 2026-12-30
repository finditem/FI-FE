"use client";

import { useState, useEffect } from "react";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";
import useAppInfiniteQuery from "@/api/_base/query/useAppInfiniteQuery";
import { PostItem, PostSearchResponse } from "../types/PostItemType";
import { useAuthStore } from "@/store";
import {
  buildPostSearchQuery,
  type PostSearchQueryParams,
} from "@/utils/buildPostSearchQuery/buildPostSearchQuery";

export const useGetPosts = ({
  address,
  size = 10,
  postType,
  postStatus = "",
  category,
  sortType = "LATEST",
  enabled = true,
}: PostSearchQueryParams & {
  /** false면 요청하지 않는다. 경찰청 목록을 보는 동안 끈다. 기본값 true */
  enabled?: boolean;
}) => {
  const query = buildPostSearchQuery({ address, size, postType, postStatus, category, sortType });

  const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return useAppInfiniteQuery<PostSearchResponse, unknown, PostItem[]>(
    "public",
    ["posts", address, postType, postStatus, category, sortType, size],
    `/posts/search?${query}`,
    {
      placeholderData: keepPreviousData,
      getNextPageParam: (lastPage) => lastPage.result.nextCursor ?? undefined,
      select: (data: InfiniteData<PostSearchResponse>) =>
        data.pages.flatMap((page) => page.result.postList),
      throwOnError: true,
      enabled: enabled && isMounted && isAuthInitialized,
    }
  );
};
