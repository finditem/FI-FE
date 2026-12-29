import { ApiBaseResponseType } from "@finditem/core/api";
import { CategoryType, ItemStatus, PostType } from "@/types";

/** 게시글 목록 정렬 기준. */
export type SortFilterValue = "LATEST" | "OLDEST" | "MOST_FAVORITED" | "MOST_VIEWED";

export interface GetListResponse extends ApiBaseResponseType<ListResult> {}

export interface ListResult {
  hasNext: boolean;
  nextCursor: number;
  posts: PostItem[];
}

export interface PostItem {
  id: number;
  title: string;
  summary: string;
  thumbnailImageUrl: string;
  address: string;
  postStatus: ItemStatus;
  postType: PostType;
  category: CategoryType;
  favoriteCount: number;
  favoriteStatus: boolean;
  viewCount: number;
  isNew: boolean;
  isHot: boolean;
  createdAt: string;
  imageCount: number;
}

export type PostSearchResult = {
  postList: PostItem[];
  nextCursor: string | null;
  hasNext: boolean;
};

export type PostSearchResponse = ApiBaseResponseType<PostSearchResult>;
