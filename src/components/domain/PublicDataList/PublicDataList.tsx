"use client";

import { useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { EmptyState, LoadingState } from "@/components";
import { useInfiniteScroll } from "@finditem/core/react";
import { PublicDataItem, PublicDataResponse } from "@/types";
import { useToast } from "@/context/ToastContext";
import { cn } from "@finditem/core/utils";
import { usePublicDataListQuery } from "@/api/fetch/publicData";
import PublicDataItemCard from "../PublicDataItemCard/PublicDataItemCard";

const PublicDataList = () => {
  const t = useTranslations("PublicDataList");
  const { addToast } = useToast();

  const {
    data,
    isLoading,
    isError,
    isPlaceholderData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePublicDataListQuery();

  const { ref } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const items = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page: PublicDataResponse) => {
      const itemData = page?.items?.item || [];
      return Array.isArray(itemData) ? itemData : [itemData];
    }) as PublicDataItem[];
  }, [data?.pages]);

  useEffect(() => {
    if (isError) {
      addToast(t("loadFailedToast"), "error");
    }
  }, [isError, addToast, t]);

  if (isLoading) return <LoadingState />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={{
          iconName: "NoPosts",
          iconSize: 70,
        }}
        title={isError ? t("errorTitle") : t("emptyTitle")}
      />
    );
  }

  return (
    // 조건을 바꾼 뒤 새 결과가 오기 전까지는 직전 목록을 흐리게 보여 준다. 응답이 빠르면 흐려졌다 돌아오는 게
    // 깜빡임으로 보이므로 200ms 넘게 기다릴 때만 흐리게 한다(흐려질 때만 delay).
    <section
      aria-label={t("listAriaLabel")}
      aria-busy={isPlaceholderData}
      className={cn(
        "transition-opacity",
        isPlaceholderData ? "opacity-50 delay-200" : "opacity-100 delay-0"
      )}
    >
      <ul>
        {items.map((item, index) => (
          <PublicDataItemCard key={`${item.atcId}-${index}`} item={item} />
        ))}
      </ul>
      {hasNextPage && <div ref={ref} className="h-10 w-full" />}
      {isFetchingNextPage && <LoadingState />}
    </section>
  );
};

export default PublicDataList;
