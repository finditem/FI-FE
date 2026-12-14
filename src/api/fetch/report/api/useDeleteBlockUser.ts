"use client";

import { useAppMutation } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";

interface DeleteBlockUserParams {
  userId: number;
}

export const useDeleteBlockUser = () => {
  const queryClient = useQueryClient();

  return useAppMutation<DeleteBlockUserParams>(
    "auth",
    ({ userId }) => `reports/${userId}/block`,
    "delete",
    {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ["user-block-list"],
        });
        queryClient.invalidateQueries({ queryKey: ["posts"] });
      },
    }
  );
};
