import { ApiBaseResponseType } from "@finditem/core/api";
import { CommentItemType } from "@/types";

export interface GetPostsCommentsResponse extends ApiBaseResponseType<GetPostsCommentsData> {}

export type GetPostsCommentsData = {
  comments: CommentItemType[];
  hasNext: boolean;
  nextPage: number;
  totalCommentCount: number;
  remainingCount: number;
};
