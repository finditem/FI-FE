"use client";

import { useState } from "react";
import { NoticeDetail } from "@/api/fetch/notice";
import { Icon, ImageViewerModal } from "@/components";
import GuestLoginModal from "@/components/domain/GuestLoginModal/GuestLoginModal";
import { formatViewCount } from "@finditem/core/utils";
import { cn } from "@finditem/core/utils";
import { formatDate } from "@finditem/core/utils";
import Image from "next/image";
import { useToggleLike } from "../../../../_hooks/useToggleLike/useToggleLike";
import { useLocale, useTranslations } from "next-intl";

const BADGE_DEFAULT_STYLE = "inline-block rounded-full px-2 py-1 text-caption2-medium text-white";

const NoticeDetailBadges = ({ isNew, isHot }: { isNew: boolean; isHot: boolean }) => {
  if (!isNew && !isHot) return null;

  return (
    <div className="flex items-center gap-1">
      {isNew && <div className={cn(BADGE_DEFAULT_STYLE, "bg-fill-brand-normal-default")}>NEW</div>}
      {isHot && <div className={cn(BADGE_DEFAULT_STYLE, "bg-system-favorite")}>HOT</div>}
    </div>
  );
};

interface NoticeDetailContentProps {
  noticeDetail: NoticeDetail;
  isLoggedIn: boolean;
  /**
   * `likeStatus`가 사용자 기준으로 확정된 데이터인지 여부입니다. (default: true)
   * 서버의 익명 데이터만 있는 동안 `false`로 넘기면 추천 버튼을 비활성화해 잘못된 요청을 막습니다.
   */
  isPersonalized?: boolean;
}

const NoticeDetailContent = ({
  noticeDetail,
  isLoggedIn,
  isPersonalized = true,
}: NoticeDetailContentProps) => {
  const t = useTranslations("NoticePage.detail");
  const locale = useLocale();
  const isKo = locale === "ko";
  const [imageViewerState, setImageViewerState] = useState<{
    isOpen: boolean;
    initialIndex: number;
  }>({ isOpen: false, initialIndex: 0 });
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);

  const noticeId = noticeDetail?.noticeId;
  const { handleToggleLike, isPending: isLikePending } = useToggleLike({
    noticeId,
    isLoggedIn,
    openGuestModal: () => setIsGuestModalOpen(true),
  });
  const {
    title,
    content,
    viewCount,
    likeCount,
    authorName,
    isNew,
    isHot,
    createdAt,
    images,
    likeStatus,
  } = noticeDetail;

  return (
    <section className="space-y-3 px-5 py-[30px]">
      <NoticeDetailBadges isNew={isNew} isHot={isHot} />

      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-h2-bold text-layout-header-default">{title}</h1>
          <div className="text-body2-regular text-layout-body-default">
            {/* 상대 시간 라벨은 서버 렌더 시각과 hydration 시각이 경계를 넘으면 달라질 수 있어 경고를 억제한다. */}
            <time
              dateTime={createdAt}
              className="after:mx-2 after:content-['·']"
              suppressHydrationWarning
            >
              {formatDate(createdAt)}
            </time>
            <span>{authorName}</span>
          </div>
        </div>
        <p className="whitespace-pre-line text-body1-regular text-layout-header-default">
          {content}
        </p>

        <div className="flex flex-col gap-[14px]">
          {images &&
            images.map((image, index) => (
              <button
                key={image}
                type="button"
                className="w-full"
                onClick={() => setImageViewerState({ isOpen: true, initialIndex: index })}
                aria-label={t("viewImageAriaLabel", { index: index + 1 })}
              >
                <Image
                  src={image}
                  alt={t("imageAlt")}
                  width={0}
                  height={0}
                  sizes="100vw"
                  className="h-auto w-full rounded-[10px]"
                  style={{ width: "100%", height: "auto" }}
                />
              </button>
            ))}
        </div>

        <div className="flex gap-3 text-body2-regular text-neutral-strong-placeholder">
          <button
            type="button"
            aria-label={likeStatus ? t("unlikeAriaLabel") : t("likeAriaLabel")}
            onClick={() => handleToggleLike(likeStatus)}
            className="flex items-center gap-1"
            disabled={isLikePending || !isPersonalized}
          >
            <Icon
              name={likeStatus ? "LikeActive" : "Like"}
              size={16}
              className={cn(
                "text-border-divider-default transition-colors",
                likeStatus && "text-system-favorite"
              )}
            />
            <span>
              {t("recommendCount", { count: isKo ? formatViewCount(likeCount) : likeCount })}
            </span>
          </button>
          <div className="flex items-center gap-1">
            <Icon name="Eye" size={16} className="text-border-divider-default" />
            <span>{t("viewCount", { count: isKo ? formatViewCount(viewCount) : viewCount })}</span>
          </div>
        </div>
      </div>

      {images && images.length > 0 && (
        <ImageViewerModal
          images={images}
          initialIndex={imageViewerState.initialIndex}
          isOpen={imageViewerState.isOpen}
          onClose={() => setImageViewerState((prev) => ({ ...prev, isOpen: false }))}
        />
      )}

      <GuestLoginModal isOpen={isGuestModalOpen} onClose={() => setIsGuestModalOpen(false)} />
    </section>
  );
};

export default NoticeDetailContent;
