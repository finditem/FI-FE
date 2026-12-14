import { useAppMutation, ApiBaseResponseType } from "@finditem/core/api";
import { DeleteAccountType } from "../types/DeleteAccountType";

export const useDeleteAccount = () => {
  return useAppMutation<DeleteAccountType, ApiBaseResponseType<null>, ApiBaseResponseType<null>>(
    "auth",
    "/users/me",
    "delete",
    undefined,
    { sendDeleteBody: true }
  );
};
