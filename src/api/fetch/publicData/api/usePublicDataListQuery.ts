"use client";

import { useParams, useSearchParams } from "next/navigation";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";
import { PublicDataResponse } from "@/types";
import { buildPublicDataUrl } from "@/utils/buildPublicDataUrl/buildPublicDataUrl";
import useAppInfiniteQuery from "@/api/_base/query/useAppInfiniteQuery";

export const usePublicDataListQuery = () => {
  const searchParams = useSearchParams();
  const paramsConfig = useParams();

  const typeParam = (searchParams.get("type") || paramsConfig.type || "lost") as string;
  const type = typeParam.toLowerCase() === "found" ? "found" : "lost";

  const categoryValue = searchParams.get("category") || "";
  const region = searchParams.get("region") || "";
  const keyword = searchParams.get("keyword") || "";

  const url = buildPublicDataUrl({ type, category: categoryValue, region, keyword });

  return useAppInfiniteQuery<PublicDataResponse, Error, InfiniteData<PublicDataResponse>>(
    "public",
    ["publicDataList", type, categoryValue, region, keyword],
    url,
    {
      // 필터를 바꾸는 동안 목록이 로딩 화면으로 접혔다 펴지지 않도록 직전 결과를 보여 준다.
      placeholderData: keepPreviousData,
      pageParamName: "pageNo",
      initialPageParam: 1,
      getNextPageParam: (lastPage) => {
        const { pageNo, numOfRows, totalCount } = lastPage;
        const isLastPage = pageNo * numOfRows >= totalCount;
        return isLastPage ? undefined : pageNo + 1;
      },
    }
  );
};
