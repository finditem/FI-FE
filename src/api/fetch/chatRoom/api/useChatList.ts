import { useAppInfiniteQuery, ApiBaseResponseType } from "@finditem/core/api";
import { ChatListFilter, ChatListType, ChatRoom } from "../types/ChatRoomResponse";

interface UseChatListParams extends ChatListFilter {
  /** 한 번에 불러올 채팅방 수 (default: 10) */
  size?: number;
  /** 조회할지 여부 (default: true) */
  enabled?: boolean;
}

/**
 * 내 채팅방 목록을 이어서 조회한다. 화면에 들어올 때마다 다시 조회한다.
 *
 * @param params - 종류, 지역, 정렬과 조회 설정
 *
 * @example
 * ```ts
 * const { data: chatList, fetchNextPage } = useChatList({ type: "LOST", address: "", sort: "LATEST" });
 * ```
 */
const useChatList = ({ type, address, sort, size = 10, enabled = true }: UseChatListParams) =>
  useAppInfiniteQuery<ApiBaseResponseType<ChatListType>, unknown, ChatRoom[]>(
    "auth",
    ["chatList", size, type, address, sort],
    `/users/me/chats?size=${size}&type=${type === "ALL" ? "" : type}&address=${address}&sort=${sort}`,
    {
      enabled,
      // 목록 밖에 있는 동안은 목록 소켓 구독이 없고 알림도 늦게 올 수 있어, 들어올 때마다 안 읽은 수를 다시 불러온다.
      refetchOnMount: "always",
      select: (data) => data.pages.flatMap((page) => page.result.chatRooms),
    }
  );

export default useChatList;
