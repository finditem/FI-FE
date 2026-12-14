import { ApiBaseResponseType } from "@finditem/core/api";

export interface PostDeleteDetailResponse extends ApiBaseResponseType<PostDeleteDetailResult> {}

export interface PostDeleteDetailRequestBody {
  postId: number;
}

export interface PostDeleteDetailResult {
  postId: number;
}
