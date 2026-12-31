"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useHideReview } from "@finditem/core/api";
import { Button, Chip, KebabMenuButton, ProfileAvatar } from "@/components";
import { useToast } from "@/context/ToastContext";
import useFormatDate from "@/hooks/useFormatDate/useFormatDate";
import { useClickOutside } from "@finditem/core/react";
import type { ReviewCardData } from "@/types";

interface ReviewCardProps {
  data: ReviewCardData;
  /** 후기 숨기기 케밥 메뉴 노출 여부. 본인이 받은 후기를 보는 화면에서만 true로 둔다. */
  showHideMenu?: boolean;
  /** 숨기기 API 성공 후 현재 목록 상태를 갱신할 때 사용합니다. */
  onHidden?: (reviewId: number) => void;
}

/**
 * 찾길 후기 카드 하나를 렌더합니다.
 *
 * @remarks
 * - `showHideMenu`가 true일 때만 케밥 메뉴(후기 숨기기 버튼)를 노출합니다.
 * - 숨기기 성공 시 `onHidden`으로 목록에서 제거할 후기 ID를 전달합니다.
 */
const ReviewCard = ({ data, showHideMenu = true, onHidden }: ReviewCardProps) => {
  const t = useTranslations("ReviewCard");
  const tHide = useTranslations("useHideReview");
  const { addToast } = useToast();
  const formatDate = useFormatDate();
  const [isKebabMenuOpen, setIsKebabMenuOpen] = useState(false);
  const kebabMenuRef = useClickOutside(() => setIsKebabMenuOpen(false));
  const { avatarUrl, nickname, location, createdAt, content, tagLabel, extraTagCount } = data;
  const { mutate: hideReview, isPending: isHiding } = useHideReview(data.id, {
    onSuccess: () => {
      addToast(tHide("hideSuccess"), "success");
      setIsKebabMenuOpen(false);
      onHidden?.(data.id);
    },
    onError: () => addToast(tHide("hideError"), "error"),
  });

  return (
    <li className="w-full px-5 py-[30px]">
      <div className="flex items-center gap-2">
        <ProfileAvatar src={avatarUrl} alt={nickname} size={60} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex w-full items-center justify-between">
            <p className="flex-1 truncate text-body1-semibold text-layout-header-default">
              {nickname}
            </p>
            {showHideMenu && (
              <div ref={kebabMenuRef} className="relative">
                <KebabMenuButton
                  ariaLabel={t(isKebabMenuOpen ? "menuCloseAriaLabel" : "menuOpenAriaLabel")}
                  aria-expanded={isKebabMenuOpen}
                  size="small"
                  onClick={() => setIsKebabMenuOpen((prev) => !prev)}
                />

                {isKebabMenuOpen && (
                  <Button
                    ignoreBase
                    icon={{ name: "Eye", size: 24 }}
                    disabled={isHiding}
                    onClick={() => hideReview(undefined)}
                    className="glass-card absolute right-0 top-full z-10 mt-1 flex items-center gap-2 text-nowrap rounded-[20px] border border-white px-7 py-[15px] text-h3-medium text-system-warning bg-fill-neutral-subtle-default"
                  >
                    {t("hideReview")}
                  </Button>
                )}
              </div>
            )}
          </div>
          <p className="text-body2-regular text-layout-body-default">
            {location && (
              <span className="after:inline-block after:px-1 after:content-['·']">{location}</span>
            )}
            <time dateTime={createdAt}>{formatDate(createdAt)}</time>
          </p>
        </div>
      </div>

      {content && (
        <p className="mt-3 line-clamp-2 text-body2-medium text-neutral-normal-default">{content}</p>
      )}

      <div className="mt-3 flex items-center gap-1">
        <Chip label={tagLabel} type="neutralStrong" />
        {!!extraTagCount && <Chip label={`+${extraTagCount}`} type="brandSubtle" />}
      </div>
    </li>
  );
};

export default ReviewCard;
