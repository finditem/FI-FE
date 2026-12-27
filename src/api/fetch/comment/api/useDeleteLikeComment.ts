import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation } from "@finditem/core/api";
import { PostCommentLikeResponse, ToggleCommentLikeVariables } from "../types/CommentType";
import { GetPostsCommentsResponse } from "../types/GetPostsComments";

type LikeOptimisticContext = {
  previous?: GetPostsCommentsResponse;
};

export const useDeleteLikeComment = () => {
  const queryClient = useQueryClient();

  return useAppMutation<ToggleCommentLikeVariables, PostCommentLikeResponse>(
    "auth",
    ({ commentId }) => `/comments/${commentId}/likes`,
    "delete",
    {
      onMutate: async ({ commentId, queryKey }) => {
        await queryClient.cancelQueries({ queryKey });

        const previous = queryClient.getQueryData<GetPostsCommentsResponse>(queryKey);

        queryClient.setQueryData<GetPostsCommentsResponse | undefined>(queryKey, (old) => {
          if (!old?.result?.comments) return old;

          return {
            ...old,
            result: {
              ...old.result,
              comments: old.result.comments.map((comment) => {
                if (comment.id !== commentId) return comment;
                if (!comment.isLike) return comment;

                return {
                  ...comment,
                  isLike: false,
                  likeCount: Math.max(0, (comment.likeCount ?? 0) - 1),
                };
              }),
            },
          };
        });

        return { previous };
      },

      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/users/me/comments"] });
      },

      onError: (_error, { queryKey }, context) => {
        const typedContext = context as LikeOptimisticContext | undefined;

        if (typedContext?.previous) {
          queryClient.setQueryData(queryKey, typedContext.previous);
        }
      },

      onSettled: (_, __, { queryKey }) => {
        queryClient.invalidateQueries({ queryKey });
      },
    }
  );
};
