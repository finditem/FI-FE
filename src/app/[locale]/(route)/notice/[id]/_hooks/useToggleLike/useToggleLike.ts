import { useMemo } from "react";
import { throttle } from "es-toolkit/compat";
import { useTranslations } from "next-intl";
import { useToast } from "@/context/ToastContext";
import { useDeleteNoticeLike, usePostNoticeLike } from "@finditem/core/api";

interface ToggleLikeProps {
  noticeId: number;
  isLoggedIn: boolean;
  openGuestModal: () => void;
}

export const useToggleLike = ({ noticeId, isLoggedIn, openGuestModal }: ToggleLikeProps) => {
  const tPostLike = useTranslations("usePostNoticeLike");
  const tDeleteLike = useTranslations("useDeleteNoticeLike");
  const { addToast } = useToast();
  const { mutate: postLike, isPending: postPending } = usePostNoticeLike(noticeId, {
    onSuccess: () => addToast(tPostLike("likeSuccess"), "success"),
    onError: () => addToast(tPostLike("likeError"), "error"),
  });
  const { mutate: deleteLike, isPending: deletePending } = useDeleteNoticeLike(noticeId, {
    onSuccess: () => addToast(tDeleteLike("likeDeleteSuccess"), "success"),
    onError: () => addToast(tDeleteLike("likeDeleteError"), "error"),
  });

  const toggleLike = useMemo(
    () =>
      throttle((likeStatus: boolean) => {
        likeStatus ? deleteLike({}) : postLike({});
      }, 300),
    [postLike, deleteLike]
  );

  const handleToggleLike = (likeStatus: boolean) => {
    if (!isLoggedIn) {
      openGuestModal();
      return;
    }

    toggleLike(likeStatus);
  };

  return {
    handleToggleLike,
    isPending: postPending || deletePending,
  };
};
