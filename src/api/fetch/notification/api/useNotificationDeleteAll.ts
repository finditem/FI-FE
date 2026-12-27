import { useAppMutation } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";

const useNotificationDeleteAll = () => {
  const queryClient = useQueryClient();

  return useAppMutation("auth", "/notifications/all", "delete", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificationList"] });
    },
  });
};

export default useNotificationDeleteAll;
