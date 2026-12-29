import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { throttle } from "es-toolkit/compat";
import { useGetUsersMe } from "@/api/fetch/user";
import { useDeletePostFavorites, usePostFavorites } from "@finditem/core/api";
import { useToast } from "@/context/ToastContext";

interface ToggleFavoriteProps {
  postId: number;
  openGuestModal: () => void;
}

export const useToggleFavorite = ({ postId, openGuestModal }: ToggleFavoriteProps) => {
  const { addToast } = useToast();
  const tAdd = useTranslations("usePostFavorites");
  const tRemove = useTranslations("useDeletePostFavorites");
  const { mutate: postFavorite, isPending: postPending } = usePostFavorites(postId, {
    onSuccess: () => addToast(tAdd("addSuccess"), "success"),
    onError: () => addToast(tAdd("addError"), "error"),
  });
  const { mutate: deleteFavorite, isPending: deletePending } = useDeletePostFavorites(postId, {
    onSuccess: () => addToast(tRemove("removeSuccess"), "success"),
    onError: () => addToast(tRemove("removeError"), "error"),
  });
  const { data: me } = useGetUsersMe();

  const toggleFavorite = useMemo(
    () =>
      throttle((favoriteStatus: boolean) => {
        favoriteStatus ? deleteFavorite({ postId }) : postFavorite({ postId });
      }, 300),
    [postId, postFavorite, deleteFavorite]
  );

  const handleToggleFavorite = (favoriteStatus: boolean) => {
    if (!me) {
      openGuestModal();
      return;
    }

    toggleFavorite(favoriteStatus);
  };

  return {
    handleToggleFavorite,
    isPending: postPending || deletePending,
  };
};
