import { ApiBaseResponseType } from "@finditem/core/api";

interface NoticeMetaData {
  title: string;
  description: string;
}

export interface GetNoticeMetaDataResponse extends ApiBaseResponseType<NoticeMetaData> {}
