"use client";

import { useSearchParams } from "next/navigation";
import type { ChatListFilter } from "@/api/fetch/chatRoom/types/ChatRoomResponse";

/**
 * 채팅 목록 주소창의 필터를 목록 조회 훅에 넘길 값으로 바꿉니다.
 *
 * @returns 종류, 지역, 정렬. 주소창에 없거나 알 수 없는 값은 전체, 모든 지역, 최신순으로 봅니다.
 */

/**
 * @example
 * ```tsx
 * const filter = useChatListFilter();
 * const { data: chatList } = useChatList(filter);
 * ```
 */

const useChatListFilter = (): ChatListFilter => {
  const searchParams = useSearchParams();
  const type = searchParams.get("type")?.toLowerCase();
  const sort = searchParams.get("sort")?.toLowerCase();

  return {
    type: type === "lost" ? "LOST" : type === "found" ? "FOUND" : "ALL",
    address: searchParams.get("region") ?? "",
    sort: sort === "oldest" ? "OLDEST" : "LATEST",
  };
};

export default useChatListFilter;
