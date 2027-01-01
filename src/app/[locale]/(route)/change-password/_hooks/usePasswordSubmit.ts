"use client";
"use no memo";

import { FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import { useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { useGetUsersMe, usePostChangePassword } from "@finditem/core/api";
import { useToast } from "@/context/ToastContext";
import { getAdminUrl } from "@/utils/getAdminUrl/getAdminUrl";

export const usePasswordSubmit = () => {
  const router = useRouter();
  const t = useTranslations("usePostChangePassword");
  const { addToast } = useToast();

  const { data: userData } = useGetUsersMe();
  const { mutateAsync, isPending } = usePostChangePassword({
    onSuccess: () => addToast(t("changeSuccess"), "success"),
    onError: () => addToast(t("changeError"), "error"),
  });

  const {
    watch,
    formState: { errors },
  } = useFormContext();

  const [newPassword, newPasswordConfirm] = watch(["newPassword", "newPasswordConfirm"]);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();

    await mutateAsync({ newPassword, newPasswordConfirm });

    if (userData?.result?.role === "ADMIN") {
      router.push(getAdminUrl("/admin"));
    } else {
      router.push("/mypage");
    }
  };

  const buttonDisabled =
    isPending ||
    !!errors.newPassword ||
    !newPassword ||
    !newPasswordConfirm ||
    newPassword !== newPasswordConfirm;

  return {
    handlePasswordChange,
    buttonDisabled,
  };
};
