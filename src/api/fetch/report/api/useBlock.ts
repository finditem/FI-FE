"use client";

import { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";

/**
 * 유저를 차단한다. 성공하면 차단 목록과 게시글 목록 캐시를 무효화한다. 스낵바, 화면 이동 같은 화면 반응은
 * 쓰는 쪽에서 options로 넘긴다.
 *
 * @param userId - 차단할 유저 id
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: blockUser } = useBlock(userId, { onSuccess: onClose });
 *
 * blockUser();
 * ```
 */
export const useBlock = (
  userId: number,
  options?: AppMutationOptions<void, unknown, AxiosError>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<void, unknown, AxiosError>("auth", `/reports/${userId}/block`, "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["user-block-list"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      options?.onSuccess?.(...args);
    },
  });
};
