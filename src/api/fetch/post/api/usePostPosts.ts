"use client";

import { useAppMutation, AppMutationOptions } from "@finditem/core/api";
import { PostPostsWriteResponse } from "../types/PostWriteType";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 게시글을 등록합니다. 등록에 성공하면 게시글 목록, 내 게시글 목록, 비슷한 게시글 캐시를 무효화합니다.
 *
 * @remarks
 * 토스트, 화면 이동, 매뉴얼 팝업 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`로 넘깁니다.
 * 목록을 다시 불러온 뒤에 `options.onSuccess`가 같은 인자로 호출됩니다.
 *
 * @param options - 등록 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutateAsync } = usePostPosts({
 *   onSuccess: ({ result }) => router.replace(`/list/${result.id}`),
 * });
 * ```
 */
export const usePostPosts = (options?: AppMutationOptions<FormData, PostPostsWriteResponse>) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, PostPostsWriteResponse>("auth", "/posts", "post", {
    ...options,
    onSuccess: async (...args) => {
      const [, variables] = args;
      if (variables.has("tempPostId")) {
        queryClient.invalidateQueries({ queryKey: ["temp-post"] });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["posts"] }),
        queryClient.invalidateQueries({ queryKey: ["/users/me/posts"] }),
        queryClient.invalidateQueries({ queryKey: ["similar"] }),
      ]);
      await options?.onSuccess?.(...args);
    },
  });
};
