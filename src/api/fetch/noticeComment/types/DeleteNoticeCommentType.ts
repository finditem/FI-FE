import { ApiBaseResponseType } from "@finditem/core/api";
import { QueryKey } from "@tanstack/react-query";

export interface DeleteNoticeCommentResponse extends ApiBaseResponseType<string> {}

export interface DeleteNoticeCommentVariables {
  commentId: number;
  queryKey: QueryKey;
}
