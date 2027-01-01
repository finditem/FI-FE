"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import {
  DeleteNoticeCommentResponse,
  DeleteNoticeCommentVariables,
} from "../types/DeleteNoticeCommentType";

/**
 * 공지 댓글이나 답글을 삭제한다. 성공하면 넘겨받은 목록 캐시를 무효화한다. 토스트 같은 화면 반응은 쓰는
 * 쪽에서 options로 넘긴다.
 *
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: deleteComment } = useDeleteNoticeComment({ onSuccess: showToast });
 *
 * deleteComment({ commentId: 1, queryKey: ["notice-comments", noticeId] });
 * ```
 */
export const useDeleteNoticeComment = (
  options?: AppMutationOptions<DeleteNoticeCommentVariables, DeleteNoticeCommentResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<DeleteNoticeCommentVariables, DeleteNoticeCommentResponse>(
    "auth",
    ({ commentId }) => `/notices/comments/${commentId}`,
    "delete",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.invalidateQueries({ queryKey: args[1].queryKey });
        return options?.onSuccess?.(...args);
      },
    }
  );
};
