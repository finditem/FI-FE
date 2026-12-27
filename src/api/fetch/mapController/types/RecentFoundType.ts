import { ApiBaseResponseType } from "@finditem/core/api";

export interface RecentFoundItem {
  postId: number;
  title: string;
  thumbnailImageUrl: string;
  createdAt: string;
}

export interface RecentFoundResponse extends ApiBaseResponseType<RecentFoundItem[]> {}
