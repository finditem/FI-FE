import { useAppQuery } from "@finditem/core/api";
import { NoticeDetailResponse } from "../types/NoticeDetailType";

export const useGetNoticeDetail = ({ id }: { id: number }) => {
  return useAppQuery<NoticeDetailResponse>("public", ["notice-detail", id], `/notices/${id}`);
};
