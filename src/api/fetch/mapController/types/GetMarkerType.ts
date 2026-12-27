import { ApiBaseResponseType } from "@finditem/core/api";
import { CategoryType, ItemStatus, PostType } from "@/types";

export interface GetMarkerData {
  postId: number;
  latitude: number;
  longitude: number;
  category: CategoryType;
  postType: PostType;
  postStatus: ItemStatus;
}

export interface GetMarkerResponse extends ApiBaseResponseType<GetMarkerData[]> {}
