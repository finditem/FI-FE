import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components";
import GuestLoginModal from "@/components/domain/GuestLoginModal/GuestLoginModal";
import { PostDetailData } from "@finditem/core/api";
import { formatViewCount } from "@finditem/core/utils";
import PostChipSection from "../PostChipSection/PostChipSection";
import { useToggleFavorite } from "../../../_hooks/useToggleFavorite/useToggleFavorite";
import { useFormatPostDate } from "../../../_hooks/useFormatPostDate/useFormatPostDate";

interface PostDetailBodyProps {
  data: PostDetailData;
  /** `false`면 `favoriteStatus`가 확정되지 않은 상태라 즐겨찾기 버튼을 비활성화합니다. (default: true) */
  isPersonalized?: boolean;
}

const PostDetailBody = ({ data, isPersonalized = true }: PostDetailBodyProps) => {
  const t = useTranslations("PostDetailBody");
  const locale = useLocale();
  const { title, content, favoriteCount, postStatus, category, createdAt, viewCount } = data;
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const { handleToggleFavorite, isPending } = useToggleFavorite({
    postId: data.id,
    openGuestModal: () => setIsGuestModalOpen(true),
  });
  const formatPostDate = useFormatPostDate();
  const isKo = locale === "ko";

  return (
    <article>
      <PostChipSection chipData={{ postStatus, category }} />

      <div className="mt-[14px]">
        <div>
          <h1 className="text-[20px] font-semibold text-layout-header-default">{title}</h1>
          <time dateTime={createdAt} className="text-body2-regular text-layout-body-default">
            <span>{t("registeredLabel")}</span>{" "}
            {/* 경과 시간 라벨은 서버 렌더 시각과 hydration 시각이 경계(분·시간)를 넘으면 달라질 수 있어 경고를 억제한다. */}
            <span className="text-body2-semibold" suppressHydrationWarning>
              {formatPostDate(createdAt)}
            </span>
          </time>
        </div>

        <p className="mt-6 text-body1-regular text-layout-header-default">{content}</p>

        <ul className="mt-8 flex gap-5 text-body2-medium text-layout-body-default">
          <li className="flex items-center gap-1">
            <Icon name="EyeDetail" size={20} className="text-border-divider-default" />
            <span>
              {isKo
                ? t("viewCountLabel", { count: formatViewCount(viewCount) })
                : t("viewCountLabel", { count: viewCount })}
            </span>
          </li>
          <li>
            <button
              type="button"
              className="flex items-center gap-1"
              disabled={isPending || !isPersonalized}
              onClick={() => handleToggleFavorite(data.favoriteStatus)}
            >
              <Icon
                name="Star"
                size={20}
                className={
                  data.favoriteStatus ? "text-system-bookmark" : "text-border-divider-default"
                }
              />
              {isKo ? (
                <>
                  <span>{t("favoriteLabel")}</span>
                  <span>{formatViewCount(favoriteCount)}</span>
                </>
              ) : (
                <span>{t("favoriteCountLabel", { count: favoriteCount })}</span>
              )}
            </button>
          </li>
        </ul>
      </div>

      <GuestLoginModal isOpen={isGuestModalOpen} onClose={() => setIsGuestModalOpen(false)} />
    </article>
  );
};

export default PostDetailBody;
