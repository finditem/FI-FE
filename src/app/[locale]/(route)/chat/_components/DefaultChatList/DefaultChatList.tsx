"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Filter, EmptyState, LoadingState } from "@/components";
import ChatItem from "../ChatItem/ChatItem";
import { useSearchParams } from "next/navigation";
import FilterDropdown from "../FilterDropdown/FilterDropdown";
import useChatFilterOptions from "../../_hooks/useChatFilterOptions/useChatFilterOptions";
import useChatListFilter from "../../_hooks/useChatListFilter/useChatListFilter";
import { useChatList } from "@/api/fetch/chatRoom";
import { useToast } from "@/context/ToastContext";
import { useInfiniteScroll } from "@finditem/core/react";

interface DefaultChatListProps {
  searchUpdateQuery: (key: string, value?: string) => void;
}

const DefaultChatList = ({ searchUpdateQuery }: DefaultChatListProps) => {
  const t = useTranslations("DefaultChatList");
  const tList = useTranslations("useChatList");
  const { addToast } = useToast();
  const filter = useChatListFilter();
  const filterOptions = useChatFilterOptions();
  const searchParams = useSearchParams();
  const selectedRegion = searchParams.get("region");
  const regionDisplayText = selectedRegion || t("regionPlaceholder");
  const {
    data: chatList,
    fetchNextPage,
    isFetchingNextPage,
    hasNextPage,
    isLoading,
    isError,
  } = useChatList(filter);
  const { ref: chatListRef } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  useEffect(() => {
    if (isError) {
      addToast(tList("loadError"), "error");
    }
  }, [isError, addToast, tList]);

  return (
    <>
      <div className="flex gap-2 px-5 py-[14px] no-scrollbar">
        <Filter
          ariaLabel={regionDisplayText}
          onSelected={!!selectedRegion}
          icon={{ name: "Location", size: 16 }}
          iconPosition="leading"
          onClick={() => searchUpdateQuery("search", "region")}
        >
          {regionDisplayText}
        </Filter>
        {filterOptions.map((option) => (
          <FilterDropdown key={option.keyName} {...option} searchUpdateQuery={searchUpdateQuery} />
        ))}
      </div>

      {isLoading && <LoadingState title={t("loadingTitle")} />}
      {chatList?.length !== 0 ? (
        chatList?.map((chatRoom) => <ChatItem key={chatRoom.roomId} chatRoom={chatRoom} />)
      ) : (
        <EmptyState
          icon={{ iconName: "ChatListEmpty", iconSize: 90 }}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      )}

      {hasNextPage && <div ref={chatListRef} className="h-[100px]" />}
    </>
  );
};

export default DefaultChatList;
