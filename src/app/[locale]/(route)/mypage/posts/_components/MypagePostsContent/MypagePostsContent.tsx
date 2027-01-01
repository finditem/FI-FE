"use client";

import { useGetUsersMePosts } from "@finditem/core/api";
import { useFilterParams } from "@/hooks";
import {
  FindStatusFilterValue,
  StatusFilterValue,
  LoadingState,
  MypageEmptyUI,
  PostListItem,
} from "@/components";
import { useToast } from "@/context/ToastContext";
import { useInfiniteScroll } from "@finditem/core/react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

const MypagePostsContent = () => {
  const t = useTranslations("MypagePostsContent");
  const { status, findStatus, category, sort, startDate, endDate } = useFilterParams();
  const searchParams = useSearchParams();
  const { addToast } = useToast();

  const keyword = searchParams.get("keyword") ?? undefined;

  const {
    data: postsData,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetUsersMePosts({
    postType: status as StatusFilterValue,
    postStatus: findStatus as FindStatusFilterValue,
    category,
    startDate,
    endDate,
    keyword,
    sortType: sort ?? "LATEST",
  });

  const { ref } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  if (isLoading) return <LoadingState />;
  if (isError) addToast(t("loadError"), "error");

  return (
    <section>
      <h2 className="sr-only">{t("srOnlyTitle")}</h2>
      {postsData && postsData.length === 0 ? (
        <MypageEmptyUI pageType="posts" />
      ) : (
        <>
          <ul>
            {postsData &&
              postsData.map((item, index) => (
                <PostListItem key={index} post={item} keyword={keyword} />
              ))}
          </ul>

          <div ref={ref} className="h-10" />
        </>
      )}
    </section>
  );
};

export default MypagePostsContent;
