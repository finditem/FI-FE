import { ApiBaseResponseType } from "@finditem/core/api";

export interface GetMetaDataResponse extends ApiBaseResponseType<PostMetaDataItem> {}

export interface PostMetaDataItem {
  title: string;
  summary: string;
  thumbnailUrl: string;
  address: string;
  likeCount: number;
  commentCount: number;
  viewCount: number;
}
