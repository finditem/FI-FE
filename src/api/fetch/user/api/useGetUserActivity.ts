import { useAppInfiniteQuery, ApiBaseResponseType } from "@finditem/core/api";
import { useAuthStore } from "@finditem/core/store";
import { ActivityFilterValue } from "@/app/[locale]/(route)/mypage/activities/_types/ActivityFilterType";
import { ActivityGroupItemType, MypageActivityResponse } from "../types/MypageActivityResponse";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";

interface useGetUserActivityParams {
  type?: ActivityFilterValue;
  startDate?: string | null;
  endDate?: string | null;
  keyword?: string;
  size?: number;
}

export const useGetUserActivity = ({
  type,
  startDate,
  endDate,
  keyword,
  size = 10,
}: useGetUserActivityParams) => {
  const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);

  const queryParams = new URLSearchParams();
  if (keyword) queryParams.set("keyword", keyword);
  if (type) queryParams.set("type", type);
  if (startDate && endDate) {
    queryParams.set("startDate", startDate);
    queryParams.set("endDate", endDate);
  }

  queryParams.set("size", size.toString());
  return useAppInfiniteQuery<
    MypageActivityResponse,
    ApiBaseResponseType<null>,
    ActivityGroupItemType[]
  >(
    "auth",
    ["/users/me/activities", type, startDate, endDate, keyword],
    `/users/me/activities?${queryParams}`,
    {
      placeholderData: keepPreviousData,
      getNextPageParam: (lastPage) => lastPage.result.nextCursor ?? undefined,
      select: (data: InfiniteData<MypageActivityResponse>) =>
        data.pages.flatMap((page) => page.result.activities),
      enabled: isAuthInitialized,
    }
  );
};
