"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, AppMutationOptions } from "@finditem/core/api";
import {
  PostDeleteDetailRequestBody,
  PostDeleteDetailResponse,
} from "../types/PostDeleteDetailType";

/**
 * 게시글을 삭제합니다. 삭제에 성공하면 게시글 목록과 내 게시글 목록 캐시를 무효화합니다.
 *
 * @remarks
 * 토스트와 화면 이동 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`로 넘깁니다.
 * 목록을 다시 불러온 뒤에 `options.onSuccess`가 같은 인자로 호출됩니다.
 *
 * @param id - 삭제할 게시글의 id
 * @param options - 삭제 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutate } = useDeleteDetailPost(postId, {
 *   onSuccess: () => router.replace("/list"),
 * });
 * ```
 */
export const useDeleteDetailPost = (
  id: number,
  options?: AppMutationOptions<PostDeleteDetailRequestBody, PostDeleteDetailResponse>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<PostDeleteDetailRequestBody, PostDeleteDetailResponse>(
    "auth",
    `/posts/${id}`,
    "delete",
    {
      ...options,
      onSuccess: async (...args) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["posts"] }),
          queryClient.invalidateQueries({ queryKey: ["/users/me/posts"] }),
        ]);
        await options?.onSuccess?.(...args);
      },
    },
    { sendDeleteBody: true }
  );
};
