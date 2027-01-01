"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToast } from "@/context/ToastContext";
import { usePostPostsComments } from "@/api/fetch/comment";
import { UseFormReturn } from "react-hook-form";

interface UsePostCommentSubmitProps {
  postId: number;
  methods: UseFormReturn<{ content: string }>;
  isLoggedIn: boolean;
  openGuestModal: () => void;
}

export const usePostCommentSubmit = ({
  postId,
  methods,
  isLoggedIn,
  openGuestModal,
}: UsePostCommentSubmitProps) => {
  const [images, setImages] = useState<File[]>([]);
  const t = useTranslations("usePostPostsComments");
  const { addToast } = useToast();
  const { mutate, isPending } = usePostPostsComments(postId, {
    onSuccess: () => addToast(t("commentSuccess"), "success"),
    onError: () => addToast(t("commentError"), "error"),
  });

  const handleCommentSubmit = (data: { content: string }) => {
    if (!isLoggedIn) {
      openGuestModal();
      return;
    }

    if (isPending) return;

    const trimmedContent = data.content.trim();
    if (!trimmedContent && images.length === 0) return;

    const formData = new FormData();

    const request = {
      content: trimmedContent,
      parentId: null,
    };

    formData.append("request", new Blob([JSON.stringify(request)], { type: "application/json" }));

    images.forEach((image) => formData.append("image", image));

    mutate(formData, {
      onSuccess: () => {
        methods.reset({ content: "" });
        setImages([]);
      },
    });
  };

  return {
    handleCommentSubmit,
    isPending,
    images,
    setImages,
  };
};
