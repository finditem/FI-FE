import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { PostNoticeCommentResponse } from "../types/PostNoticeComments";

/**
 * 공지에 댓글이나 답글을 등록한다. 성공하면 공지의 댓글 목록 캐시를 무효화한다. 답글 목록은 무효화하지
 * 않으므로, 답글을 등록할 때는 쓰는 쪽에서 해당 답글 목록을 무효화한다. 토스트 같은 화면 반응은 쓰는 쪽에서
 * options로 넘긴다.
 *
 * @param noticeId - 댓글을 등록할 공지의 id
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: postComment } = usePostNoticeComment(noticeId, { onSuccess: showToast });
 *
 * postComment(formData);
 * ```
 */
export const usePostNoticeComment = (
  noticeId: number,
  options?: AppMutationOptions<FormData, PostNoticeCommentResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, PostNoticeCommentResponse>(
    "auth",
    `/notices/${noticeId}/comments`,
    "post",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.invalidateQueries({ queryKey: ["notice-comments", noticeId] });
        return options?.onSuccess?.(...args);
      },
    }
  );
};
