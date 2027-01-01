import {
  useAppMutation,
  type AppMutationOptions,
  PostCommentLikeResponse,
  ToggleCommentLikeVariables,
} from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";
import { GetNoticeCommentsResponse } from "../types/GetNoticeComments";
import { GetRepliesNoticeCommentsResponse } from "../types/GetRepliesNoticeComments";

type LikeTargetComment = {
  id: number;
  likeCount?: number;
  isLike?: boolean;
  like?: boolean;
};

type InfiniteNoticeLikeCacheData = {
  pages: Array<{
    result?: {
      comments?: LikeTargetComment[];
    };
  }>;
  pageParams: unknown[];
};

type FlatNoticeLikeCacheData = {
  comments: LikeTargetComment[];
};

type NoticeLikeCacheData = InfiniteNoticeLikeCacheData | FlatNoticeLikeCacheData;

type LikeOptimisticContext = {
  previous?: NoticeLikeCacheData;
};

const updateCommentLikeState = (
  comment: LikeTargetComment,
  nextIsLike: boolean
): LikeTargetComment => {
  const nextLikeCount = nextIsLike
    ? (comment.likeCount ?? 0) + 1
    : Math.max(0, (comment.likeCount ?? 0) - 1);

  return {
    ...comment,
    likeCount: nextLikeCount,
    ...(typeof comment.isLike === "boolean" ? { isLike: nextIsLike } : {}),
    ...(typeof comment.like === "boolean" ? { like: nextIsLike } : {}),
  };
};

const patchNoticeLikeCache = (
  old: NoticeLikeCacheData | undefined,
  commentId: number,
  nextIsLike: boolean
): NoticeLikeCacheData | undefined => {
  if (!old) return old;

  if ("pages" in old) {
    return {
      ...old,
      pages: old.pages.map((page) => {
        const pageComments = page.result?.comments;
        if (!pageComments) return page;

        return {
          ...page,
          result: {
            ...page.result,
            comments: pageComments.map((comment) =>
              comment.id === commentId ? updateCommentLikeState(comment, nextIsLike) : comment
            ),
          },
        };
      }),
    };
  }

  if ("comments" in old) {
    return {
      ...old,
      comments: old.comments.map((comment) =>
        comment.id === commentId ? updateCommentLikeState(comment, nextIsLike) : comment
      ),
    };
  }

  return old;
};

/**
 * 공지 댓글의 좋아요를 취소한다. 응답을 기다리지 않고 댓글 캐시를 먼저 바꾸고, 실패하면 되돌린다.
 * 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param noticeId - 댓글이 달린 공지의 id
 * @param options - 캐시를 무효화하거나 되돌린 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: deleteLike } = useDeleteNoticeCommentLike(noticeId, { onError: showToast });
 *
 * deleteLike({ commentId: 1, queryKey: ["notice-comments", noticeId] });
 * ```
 */
const useDeleteNoticeCommentLike = (
  noticeId: number,
  options?: AppMutationOptions<ToggleCommentLikeVariables, PostCommentLikeResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<ToggleCommentLikeVariables, PostCommentLikeResponse>(
    "auth",
    ({ commentId }) => `/notices/comments/${commentId}/like`,
    "delete",
    {
      ...options,
      onMutate: async ({ commentId, queryKey }) => {
        await queryClient.cancelQueries({ queryKey });

        const previous = queryClient.getQueryData<
          GetNoticeCommentsResponse | GetRepliesNoticeCommentsResponse
        >(queryKey) as NoticeLikeCacheData | undefined;

        queryClient.setQueryData<NoticeLikeCacheData | undefined>(queryKey, (old) =>
          patchNoticeLikeCache(old, commentId, false)
        );

        return { previous };
      },
      onError: (...args) => {
        const [, { queryKey }, context] = args;
        const typedContext = context as LikeOptimisticContext | undefined;

        if (typedContext?.previous) {
          queryClient.setQueryData(queryKey, typedContext.previous);
        }

        return options?.onError?.(...args);
      },
      onSettled: (...args) => {
        queryClient.invalidateQueries({ queryKey: args[2].queryKey });
        queryClient.invalidateQueries({ queryKey: ["notice-comments", noticeId] });
        return options?.onSettled?.(...args);
      },
    }
  );
};

export default useDeleteNoticeCommentLike;
