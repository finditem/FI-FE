import { useAppInfiniteQuery, ApiBaseResponseType } from "@finditem/core/api";
import { ChatMessageResponse, ChatMessage } from "../types/ChatMessageResponse";

interface UseChatMessagesOptions {
  enabled?: boolean;
}

const useChatMessages = (roomId: number, options?: UseChatMessagesOptions) => {
  return useAppInfiniteQuery<ApiBaseResponseType<ChatMessageResponse>, unknown, ChatMessage[]>(
    "auth",
    ["chatMessages", roomId],
    `/chats/${roomId}/messages`,
    {
      enabled: options?.enabled ?? true,
      select: (data) =>
        data.pages
          .slice()
          .reverse()
          .flatMap((page) => page.result.messages.slice().reverse()),
    }
  );
};

export default useChatMessages;
