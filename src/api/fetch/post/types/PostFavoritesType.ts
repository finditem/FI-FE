import { ApiBaseResponseType } from "@finditem/core/api";

export interface PostFavoritesWriteResponse extends ApiBaseResponseType<FavoriteResult> {}

export interface PostFavoritesWriteRequestBody {
  postId: number;
}

export interface FavoriteResult {
  postId: number;
  favorite: boolean;
}
