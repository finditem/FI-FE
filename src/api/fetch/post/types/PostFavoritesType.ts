import { ApiBaseResponseType } from "@finditem/core/api";

export interface PostFavoritesWriteResponse extends ApiBaseResponseType<PostFavoriteResult> {}

export interface PostFavoritesWriteRequestBody {
  postId: number;
}

export interface PostFavoriteResult {
  postId: number;
  favorite: boolean;
}
