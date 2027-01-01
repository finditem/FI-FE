"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useNotificationList } from "@/api/fetch/notification";
import { DetailHeader, HeaderDelete, HeaderSetting } from "@/components";
import { useRouter } from "@/i18n/navigation";

const AlertDetailHeader = ({
  isDeleteMode,
  setIsDeleteMode,
}: {
  isDeleteMode: boolean;
  setIsDeleteMode: (isDeleteMode: boolean) => void;
}) => {
  const t = useTranslations("AlertDetailHeader");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: notifications, isPending } = useNotificationList(searchParams.get("category"));
  const isDeleteDisabled = isPending || (notifications?.length ?? 0) === 0;

  return (
    <>
      <DetailHeader title={t("title")}>
        <HeaderDelete
          isDeleteMode={isDeleteMode}
          setIsDeleteMode={setIsDeleteMode}
          disabled={isDeleteDisabled}
        />
        <HeaderSetting onClick={() => router.push("/mypage/notifications")} />
      </DetailHeader>
      <h1 className="sr-only">{t("pageHeading")}</h1>
    </>
  );
};

export default AlertDetailHeader;
