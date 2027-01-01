"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { CommentDeleteResponse, DeleteCommentVariables } from "../types/CommentDeleteType";

/**
 * 댓글이나 답글을 삭제한다. 성공하면 넘겨받은 목록과 내가 쓴 댓글 캐시를 무효화하고, 다시 조회가 끝난 뒤
 * options의 onSuccess를 부른다. 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param options - 목록을 다시 조회한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: deleteComment } = useDeleteComment({ onSuccess: showToast });
 *
 * deleteComment({ commentId: 1, queryKey: ["post-comments", postId] });
 * ```
 */
export const useDeleteComment = (
  options?: AppMutationOptions<DeleteCommentVariables, CommentDeleteResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<DeleteCommentVariables, CommentDeleteResponse>(
    "auth",
    ({ commentId }) => `/comments/${commentId}`,
    "delete",
    {
      ...options,
      onSuccess: async (...args) => {
        const [, { queryKey }] = args;
        await Promise.all([
          queryClient.invalidateQueries({ queryKey }),
          queryClient.invalidateQueries({ queryKey: ["/users/me/comments"] }),
        ]);
        await options?.onSuccess?.(...args);
      },
    }
  );
};
