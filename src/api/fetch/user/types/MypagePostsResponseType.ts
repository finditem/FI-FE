import { ApiBaseResponseType } from "@finditem/core/api";
import { PostItem } from "../../post";

export interface MypagePostsResponseType extends ApiBaseResponseType<MypagePostsType> {}

export interface MypagePostsType {
  postList: PostItem[];
  postCount: number;
  nextCursor: number;
  hasNext: boolean;
}
