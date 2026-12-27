import { CategoryType, PostType, Radius } from "@/types";
import { PostDetailData } from "./PostDetailType";
import { ApiBaseResponseType } from "@finditem/core/api";

export interface PostPostsWriteRequestBody {
  request: PostWriteRequest;
  images: File[];
}

export interface PostPostsWriteResponse extends ApiBaseResponseType<PostDetailData> {}

export interface PostWriteRequest {
  latitude: number;
  date: string;
  longitude: number;
  radius: Radius;
  address: string;
  title: string;
  content: string;
  postType: PostType;
  category: CategoryType;
}
