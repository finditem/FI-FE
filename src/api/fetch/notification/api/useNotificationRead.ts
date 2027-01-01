import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 알림을 읽음 처리한다. 성공하면 알림 목록과 안 읽은 알림 캐시를 무효화한다. 토스트 같은 화면 반응은
 * 쓰는 쪽에서 options로 넘긴다.
 *
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: readNotification } = useNotificationRead({ onError: showToast });
 *
 * readNotification({ ids: [notificationId] });
 * ```
 */
const useNotificationRead = (options?: AppMutationOptions<unknown, unknown>) => {
  const queryClient = useQueryClient();

  return useAppMutation("auth", "/notifications/read-batch", "put", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["notificationList"] });
      return options?.onSuccess?.(...args);
    },
  });
};

export default useNotificationRead;
