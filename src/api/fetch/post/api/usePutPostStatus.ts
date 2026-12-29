"use client";

import { useAppMutation, AppMutationOptions } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";
import { PutPostStatusRequestBody } from "../types/PutPostStatusType";

/**
 * 게시글의 찾음 상태를 바꿉니다. 성공하면 그 게시글의 상세와 게시글 목록 캐시를 무효화합니다.
 *
 * @remarks
 * 토스트 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`로 넘깁니다.
 * 캐시 무효화가 먼저 실행되고, 이어서 `options.onSuccess`가 같은 인자로 호출됩니다.
 *
 * @param postId - 상태를 바꿀 게시글의 id
 * @param options - 변경 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutate } = usePutPostStatus(postId, {
 *   onSuccess: () => addToast(t("changeToFoundSuccess"), "success"),
 * });
 * ```
 */
export const usePutPostStatus = (
  postId: number,
  options?: AppMutationOptions<PutPostStatusRequestBody>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<PutPostStatusRequestBody>("auth", `/posts/${postId}/status`, "put", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["post-detail", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["/users/me/posts"] });
      return options?.onSuccess?.(...args);
    },
  });
};
