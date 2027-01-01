import { useMemo } from "react";
import { throttle } from "es-toolkit/compat";
import { useTranslations } from "next-intl";
import { useToast } from "@/context/ToastContext";
import { useDeleteNoticeCommentLike, usePostNoticeCommentLike } from "@/api/fetch/noticeComment";
import { ToggleCommentLikeVariables } from "@finditem/core/api";

interface ToggleFavoriteProps extends ToggleCommentLikeVariables {
  isLike: boolean;
}

export const useToggleNoticeCommentLike = (noticeId: number) => {
  const tPostLike = useTranslations("usePostNoticeCommentLike");
  const tDeleteLike = useTranslations("useDeleteNoticeCommentLike");
  const { addToast } = useToast();
  const { mutate: postNoticeCommentLike, isPending: postPending } = usePostNoticeCommentLike(
    noticeId,
    { onError: () => addToast(tPostLike("likeError"), "error") }
  );
  const { mutate: deleteNoticeCommentLike, isPending: deletePending } = useDeleteNoticeCommentLike(
    noticeId,
    { onError: () => addToast(tDeleteLike("likeDeleteError"), "error") }
  );

  const handleToggleFavorite = useMemo(
    () =>
      throttle(({ isLike, commentId, queryKey }: ToggleFavoriteProps) => {
        if (isLike) {
          deleteNoticeCommentLike({ commentId, queryKey });
        } else {
          postNoticeCommentLike({ commentId, queryKey });
        }
      }, 300),
    [postNoticeCommentLike, deleteNoticeCommentLike]
  );

  return {
    handleToggleFavorite,
    isPending: postPending || deletePending,
  };
};
