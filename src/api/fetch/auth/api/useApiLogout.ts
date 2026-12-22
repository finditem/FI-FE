import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";

export const useApiLogout = () => {
  return useAppMutation<void, ApiBaseResponseType<null>, ApiBaseResponseType<null>>(
    "auth",
    "/auth/logout",
    "post"
  );
};
