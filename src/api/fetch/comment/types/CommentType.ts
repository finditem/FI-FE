import { ApiBaseResponseType } from "@finditem/core/api";
import { QueryKey } from "@tanstack/react-query";

export interface PostCommentLikeResponse extends ApiBaseResponseType<FavoriteResult> {}

export interface PostLikeRequestBody {
  commentId: number;
}

export interface FavoriteResult {
  postId: number;
  favorite: boolean;
}

export interface ToggleCommentLikeVariables {
  commentId: number;
  queryKey: QueryKey;
}
