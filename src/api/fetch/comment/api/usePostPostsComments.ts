"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { PostPostsCommentResponse } from "../types/PostPostsComment";

/**
 * 게시글에 댓글이나 답글을 등록한다. 성공하면 게시글의 댓글 목록과 내가 쓴 댓글 캐시를 무효화한다. 답글
 * 목록은 무효화하지 않으므로, 답글을 등록할 때는 쓰는 쪽에서 해당 답글 목록을 무효화한다. 토스트 같은 화면
 * 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param postId - 댓글을 등록할 게시글 id
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: postComment } = usePostPostsComments(postId, { onSuccess: showToast });
 *
 * postComment(formData);
 * ```
 */
export const usePostPostsComments = (
  postId: number,
  options?: AppMutationOptions<FormData, PostPostsCommentResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, PostPostsCommentResponse>(
    "auth",
    `/comments/posts/${postId}`,
    "post",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.invalidateQueries({ queryKey: ["post-comments", postId] });
        queryClient.invalidateQueries({ queryKey: ["/users/me/comments"] });
        options?.onSuccess?.(...args);
      },
    }
  );
};
