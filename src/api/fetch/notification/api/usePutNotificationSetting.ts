import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import {
  notificationSettingRequest,
  PutNotificationSetting,
} from "../types/notificationSettingType";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 알림 설정을 바꾼다. 넘긴 항목만 바뀐다. 설정을 다시 조회할 때까지 `isPending`이 유지된다.
 * 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param options - 설정을 다시 조회한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: updateSetting } = usePutNotificationSetting({ onError: showToast });
 *
 * updateSetting({ chatEnabled: false });
 * ```
 */
export const usePutNotificationSetting = (
  options?: AppMutationOptions<notificationSettingRequest, PutNotificationSetting, unknown>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<notificationSettingRequest, PutNotificationSetting, unknown>(
    "auth",
    "/notifications/settings",
    "put",
    {
      ...options,
      onSuccess: async (...args) => {
        await queryClient.invalidateQueries({ queryKey: ["/notifications/settings"] });
        return options?.onSuccess?.(...args);
      },
    }
  );
};
