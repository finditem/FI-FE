import { ApiBaseResponseType, PostItem } from "@finditem/core/api";

export interface MypagePostsResponseType extends ApiBaseResponseType<MypagePostsType> {}

export interface MypagePostsType {
  postList: PostItem[];
  postCount: number;
  nextCursor: number;
  hasNext: boolean;
}
