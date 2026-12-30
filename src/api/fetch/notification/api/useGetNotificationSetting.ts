import { useAppQuery } from "@finditem/core/api";
import { GetNotificationSetting } from "../types/notificationSettingType";

export const useGetNotificationSetting = (options?: { enabled?: boolean }) => {
  return useAppQuery<GetNotificationSetting, unknown>(
    "auth",
    ["/notifications/settings"],
    "/notifications/settings",
    options
  );
};
