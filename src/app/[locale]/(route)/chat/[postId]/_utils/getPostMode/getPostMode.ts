import { ChatRoom, ChatRoomResponse } from "@finditem/core/api";

const getPostMode = (chatRoomData?: ChatRoom | ChatRoomResponse): "find" | "lost" => {
  return chatRoomData?.postInfo.postType === "FOUND" ? "find" : "lost";
};

export default getPostMode;
