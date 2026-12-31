import { RefObject, Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PostItem } from "@/api/fetch/post";
import { PostListItem, LoadingState } from "@/components";
import { cn } from "@finditem/core/utils";

interface DefaultListProps {
  listData?: PostItem[];
  listRef?: React.Ref<HTMLDivElement>;
  hasNextPage: boolean;
  /** 조건을 바꾼 뒤 새 결과를 기다리는 중이면 true. 직전 목록을 흐리게 보여 준다. */
  isRefreshing?: boolean;
}

const DefaultList = ({ listData, listRef, hasNextPage, isRefreshing }: DefaultListProps) => {
  const t = useTranslations("DefaultList");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted || listData === undefined) return <LoadingState />;

  return (
    <Suspense fallback={<LoadingState />}>
      <section
        aria-label={t("listAriaLabel")}
        aria-busy={isRefreshing}
        // 응답이 빠르면(수십 ms) 흐려졌다 돌아오는 게 깜빡임으로 보이므로 200ms 넘게 기다릴 때만 흐리게 한다.
        // 흐려질 때만 delay를 걸어서, 그 안에 끝나면 전환이 시작조차 하지 않는다.
        className={cn(
          "w-full transition-opacity",
          isRefreshing ? "opacity-50 delay-200" : "opacity-100 delay-0"
        )}
      >
        {listData.length === 0 ? (
          <div className="flex flex-col items-center gap-5 pt-20">
            {/* 시안의 그림 자리(142px)에 70x120 캐릭터를 가운데 둔다. 색이 고정된 그림이라 public 에셋으로 쓴다. */}
            <div className="size-[142px] flex-center">
              <Image src="/list/empty-posts.svg" alt="" aria-hidden width={70} height={120} />
            </div>
            <p className="whitespace-pre-line text-center text-h3-medium text-layout-header-default">
              {t("emptyDescription")}
            </p>
          </div>
        ) : (
          <>
            <ul>
              {listData?.map((item) => (
                <PostListItem key={item.id} post={item} linkState="list" />
              ))}
            </ul>

            {hasNextPage && <div ref={listRef} className="h-10 w-full" />}
          </>
        )}
      </section>
    </Suspense>
  );
};

export default DefaultList;
