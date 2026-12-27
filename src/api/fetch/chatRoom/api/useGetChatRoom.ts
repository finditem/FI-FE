import { ApiBaseResponseType, useAppQuery } from "@finditem/core/api";
import { ChatRoomResponse } from "../types/ChatRoomResponse";

const useGetChatRoom = ({ roomId }: { roomId: number }) => {
  return useAppQuery<ApiBaseResponseType<ChatRoomResponse>, ChatRoomResponse>(
    "auth",
    ["chatRoomDetail", roomId],
    `/chats/${roomId}`,
    { enabled: !!roomId }
  );
};

export default useGetChatRoom;
