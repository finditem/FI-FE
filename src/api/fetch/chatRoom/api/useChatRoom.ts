import { ApiBaseResponseType, useAxios } from "@finditem/core/api";
import { ChatRoomResponse } from "../types/ChatRoomResponse";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";

const useChatRoom = ({ postId, enabled = true }: { postId: number; enabled?: boolean }) => {
  const axios = useAxios("auth");
  return useQuery<ApiBaseResponseType<ChatRoomResponse>, ChatRoomResponse>({
    queryKey: ["chatRoom", postId],
    queryFn: async () => {
      const { data } = await axios.post<ApiBaseResponseType<ChatRoomResponse>>(
        `/posts/${postId}/chats`
      );
      return data;
    },
    enabled,
    retry: 1,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60,
  });
};

export default useChatRoom;
