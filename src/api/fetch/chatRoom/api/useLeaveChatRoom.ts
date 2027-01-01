import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 채팅방을 나간다. 성공하면 채팅 목록을 다시 조회하고, 나간 방의 상세와 메시지 캐시를 지운다.
 *
 * @param roomId - 나갈 채팅방 번호
 * @param options - 성공하거나 실패했을 때 실행할 콜백. 캐시를 정리한 뒤 실행한다.
 *
 * @example
 * ```ts
 * const { mutate: leaveChatRoom } = useLeaveChatRoom(roomId, { onSuccess: () => router.replace("/chat") });
 *
 * leaveChatRoom(undefined);
 * ```
 */
const useLeaveChatRoom = (roomId: number, options?: AppMutationOptions<unknown, unknown>) => {
  const queryClient = useQueryClient();

  return useAppMutation("auth", `/chats/${roomId}/leave`, "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["chatList"] });
      queryClient.invalidateQueries({ queryKey: ["chatRoom"] });

      queryClient.removeQueries({ queryKey: ["chatRoomDetail", roomId], exact: true });
      queryClient.removeQueries({ queryKey: ["chatMessages", roomId], exact: true });
      return options?.onSuccess?.(...args);
    },
  });
};

export default useLeaveChatRoom;
