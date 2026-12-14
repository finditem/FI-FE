import { resizeImage } from "@finditem/core/utils";
import { InquiryWriteFormValues } from "../../_types/InquiryWriteFormValues";
import { useGetUsersMe } from "@/api/fetch/user";
import { usePostInquiry } from "@/api/fetch/inquiry";
import { useToast } from "@/context/ToastContext";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

const useInquiryWrite = () => {
  const { data: user, isSuccess: isUserSuccess } = useGetUsersMe();
  const { addToast } = useToast();
  const router = useRouter();
  const t = useTranslations("InquiryWrite");
  const { mutate: postInquiry, isPending: isInquiryPending } = usePostInquiry({
    onSuccess: ({ result }) => {
      addToast(t("submitSuccess"), "success");
      router.replace(isUserSuccess ? `/mypage/inquiries/${result}` : "/mypage");
    },
    onError: () => addToast(t("submitError"), "error"),
  });
  const userEmail = user?.result?.email ?? "";

  const onSubmit = async ({
    title,
    content,
    inquiryType,
    email,
    images,
  }: InquiryWriteFormValues) => {
    const inquiry = { title, content, inquiryType, email };
    const formData = new FormData();
    formData.append("inquiry", new Blob([JSON.stringify(inquiry)], { type: "application/json" }));

    const originalFiles = images
      .map((image) => image.file)
      .filter((file): file is File => Boolean(file));
    const resizedFiles = await Promise.all(
      originalFiles.map(async (file) => {
        try {
          return await resizeImage(file);
        } catch {
          return file;
        }
      })
    );

    resizedFiles.forEach((file) => {
      formData.append("images", file);
    });

    postInquiry(formData);
  };

  return {
    onSubmit,
    isInquiryPending,
    userEmail,
    isUserSuccess,
  };
};

export default useInquiryWrite;
