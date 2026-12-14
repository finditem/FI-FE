import { useAppInfiniteQuery, ApiBaseResponseType } from "@finditem/core/api";
import { useAuthStore } from "@finditem/core/store";
import { InfiniteData, keepPreviousData } from "@tanstack/react-query";
import { GetInquiriesResponseType, InquiryItemType } from "../types/GetInquiriesResponseType";
import { InquiryFilterStatus } from "@/types";

interface useGetUserInquiriesParams {
  status?: InquiryFilterStatus;
  keyword?: string;
  size?: number;
}

export const useGetUserInquiries = ({ status, keyword, size = 10 }: useGetUserInquiriesParams) => {
  const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);

  const queryParams = new URLSearchParams();
  if (keyword) queryParams.set("keyword", keyword);
  if (status && status !== "ALL") queryParams.set("status", status);
  queryParams.set("size", size.toString());

  return useAppInfiniteQuery<
    GetInquiriesResponseType,
    ApiBaseResponseType<null>,
    InquiryItemType[]
  >("auth", ["/inquiries/me", status, keyword], `/inquiries/me?${queryParams}`, {
    placeholderData: keepPreviousData,
    getNextPageParam: (lastPage) => lastPage.result.nextCursor ?? undefined,
    select: (data: InfiniteData<GetInquiriesResponseType>) =>
      data.pages.flatMap((page) => page.result.content),
    enabled: isAuthInitialized,
  });
};
