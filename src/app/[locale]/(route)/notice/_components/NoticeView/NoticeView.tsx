"use client";

import NoticeList from "../NoticeList/NoticeList";
import { useGetNotices } from "@/api/fetch/notice";
import { useInfiniteScroll } from "@finditem/core/react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import NoticeListSkeleton from "./_internal/NoticeListSkeleton";

const NoticeContent = () => {
  const searchParams = useSearchParams();
  const {
    data: notices,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetNotices({
    category: searchParams.get("category") ?? undefined,
    keyword: searchParams.get("keyword") ?? undefined,
    sortType: searchParams.get("sortType") ?? undefined,
    size: Number(searchParams.get("size")) || undefined,
  });
  const { ref: noticeListRef } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  return (
    <>
      {notices && <NoticeList notices={notices} />}
      {hasNextPage && <div ref={noticeListRef} className="h-[100px]" />}
    </>
  );
};

const NoticeView = () => {
  return (
    <Suspense fallback={<NoticeListSkeleton />}>
      <NoticeContent />
    </Suspense>
  );
};

export default NoticeView;
