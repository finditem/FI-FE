import { useAppQuery } from "@finditem/core/api";
import { GetNoticeMetaDataResponse } from "../types/NoticeMetaDataType";

export const useGetNoticeMetaData = ({ noticeId }: { noticeId: number }) => {
  return useAppQuery<GetNoticeMetaDataResponse>(
    "public",
    ["noticeMeta", noticeId],
    `/notices/${noticeId}/meta`
  );
};
