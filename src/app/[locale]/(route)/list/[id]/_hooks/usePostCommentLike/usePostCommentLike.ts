import { useMemo } from "react";
import { throttle } from "es-toolkit/compat";
import {
  useDeleteLikeComment,
  usePostLikeComment,
  ToggleCommentLikeVariables,
} from "@finditem/core/api";

interface ToggleFavoriteProps extends ToggleCommentLikeVariables {
  isLike: boolean;
}

export const useToggleCommentLike = () => {
  const { mutate: postCommentLike, isPending: postPending } = usePostLikeComment();
  const { mutate: deleteCommentLike, isPending: deletePending } = useDeleteLikeComment();

  const handleToggleFavorite = useMemo(
    () =>
      throttle(({ isLike, commentId, queryKey }: ToggleFavoriteProps) => {
        if (isLike) {
          deleteCommentLike({ commentId, queryKey });
        } else {
          postCommentLike({ commentId, queryKey });
        }
      }, 300),
    [postCommentLike, deleteCommentLike]
  );

  return {
    handleToggleFavorite,
    isPending: postPending || deletePending,
  };
};
